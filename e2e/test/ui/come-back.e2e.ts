import { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowApp } from '../../testers/ui/t-flow-app.js';

// A repository you deleted and cloned again is new to T-Flow, which asks whether you trust it. When
// it may be one that you had work in, the question says so, and has two answers: it is that one, or
// it is another.

test.use({ trusted: false, usualWorktrees: true });

const TITLE = 'Rate-limit the events API per API key';

test.describe('the question about a repository that may be one of yours, come back', () => {
  for (const { answer, pressed, section } of [
    { answer: 'it is the same one', pressed: 'trustAsTheSame', section: 'Needs you' },
    { answer: 'it is another', pressed: 'trustAsAnother', section: 'On hold' },
  ] as const) {
    test(`says which, with what waits there; when ${answer}, its work is under ${section}`, async ({
      page,
      project,
      server,
      api,
      works,
      others,
    }) => {
      await api.trust();
      await works.addAt('Approve the plan', { description: TITLE });
      await project.push();
      await server.stop();
      await project.deleteLocalCopy();
      const running = await others.startIn(await project.cloneFromRemote('work/switchyard'));
      const app = new TFlowApp(page, running.server);
      await app.openWithKey();

      await expect(app.trustQuestion).toContainText('It may be a new copy of quietloop/switchyard');
      await expect(app.trustQuestion).toContainText(`which was in ${project.directory}`);
      await expect(app.trustQuestion).toContainText('1 piece of work is unfinished there');
      await expect(app.trustQuestion).toContainText('Anybody can name the same remote');
      await expect(app.trustButton).toBeHidden();
      await app[pressed].click();

      await expect(app.trustQuestion).toBeHidden();
      await expect(app.board.rowIn(section, TITLE).row).toBeVisible();
      const known = await new ApiClient(running.server).repositories();
      expect(known).toHaveLength(answer === 'it is another' ? 2 : 1);
    });
  }
});

test.describe('work whose worktree is gone', () => {
  test('says so on its row and on its page, with Retry when its branch is there to go on from', async ({
    page,
    project,
    server,
    api,
    works,
    others,
  }) => {
    await api.trust();
    const work = await works.addAt('Implement', { description: TITLE });
    await project.push();
    await server.stop();
    await project.deleteLocalCopy();
    const running = await others.startIn(await project.cloneFromRemote());
    await running.api.in(running.server.openedIn ?? '').trust('switchyard');
    const app = new TFlowApp(page, running.server);
    await app.openWithKey();

    const row = app.board.rowIn('Needs you', TITLE);
    await expect(row.row).toContainText('Its worktree is gone');
    await row.action('Retry').click();

    await expect(app.board.rowIn('In flight', TITLE).row).toBeVisible();
    await app.openWork(work);
    await expect(app.work.session.log).toContainText('Its worktree is gone');
  });
});
