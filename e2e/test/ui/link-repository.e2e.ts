import { dirname, join } from 'node:path';
import { expect, test } from '../../testers/fixtures.js';
import { TFlowCli } from '../../testers/server/t-flow-server.js';

// An issue is in a repository, and its link says which. The Add work form picks that one, wherever you
// opened T-Flow. Where it cannot, it says why and what to do, and picks none: work never starts in
// another repository without your word. What you pick yourself stays.
//
// Here `switchyard` is the repository T-Flow was started in, and `ledger` is another.

const OF_SWITCHYARD = 'https://github.com/quietloop/switchyard/issues/412';
const OF_LEDGER = 'https://github.com/quietloop/ledger/issues/12';
const TICKET = 'https://acme.atlassian.net/browse/PAY-123';

test.use({ defaultFlowTakes: 'link' });

test.describe('a link of a repository on the board', () => {
  test('picks that repository, and the work goes there', async ({ app, project, ledger }) => {
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');

    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.linkIsElsewhere).toBeHidden();
    await app.addWork.start.click();
    await expect(app.board.row('#12').repository).toHaveText('quietloop/ledger');
    expect(await ledger.project.worktrees()).toHaveLength(1);
    expect(await project.worktrees()).toEqual([]);
  });

  test('picks it when you are in no repository as well', async ({ app, ledger: _ }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('Pick a repository');

    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.start).toBeEnabled();
  });

  test('gives way to the next link: the repository follows what the form holds', async ({
    app,
    ledger: _,
  }) => {
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();
    await app.addWork.link.fill(OF_LEDGER);
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');

    await app.addWork.link.fill(OF_SWITCHYARD);
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');

    await app.addWork.link.fill(OF_LEDGER);
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await app.addWork.link.fill(TICKET);
    await expect(app.addWork.preview).toContainText('PAY-123');
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');
  });

  test('stays in the copy you are in, when you cloned the repository twice', async ({
    app,
    api,
    project,
  }) => {
    await project.push();
    const again = await project.cloneFromRemote('switchyard-for-reviews');
    await new TFlowCli(again).start('--no-open');
    await api.in(again.id).trust();
    await app.openBoardIn(again.id);
    const mine = app.addWork.repository;
    await app.addWorkButton.click();

    await app.addWork.link.fill(OF_SWITCHYARD);

    await expect(app.addWork.preview).toContainText('#412');
    await expect(mine).toHaveValue(again.id);
  });
});

test.describe('a repository that you picked yourself', () => {
  test('stays, before the link and after it, and the form says where the issue is', async ({
    app,
    project,
    ledger: _,
  }) => {
    await app.openBoardIn('ledger');
    await app.addWorkButton.click();
    await app.addWork.repository.selectOption('quietloop/switchyard');

    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.linkIsElsewhere).toContainText(
      '#12 is in quietloop/ledger. The work goes to quietloop/switchyard.',
    );
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');
    await app.addWork.repository.selectOption('quietloop/ledger');
    await expect(app.addWork.linkIsElsewhere).toBeHidden();
    await app.addWork.repository.selectOption('quietloop/switchyard');
    await app.addWork.start.click();
    await expect(app.board.row('#12').repository).toHaveText('quietloop/switchyard');
    expect(await project.worktrees()).toHaveLength(1);
  });

  test('is forgotten when the form opens anew', async ({ app, ledger: _ }) => {
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();
    await app.addWork.repository.selectOption('quietloop/switchyard');
    await app.addWork.cancel.click();

    await app.addWorkButton.click();
    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
  });
});

test.describe('a link of a repository that is not on the board', () => {
  test('says so and picks none: nothing starts until you say where', async ({ app, api }) => {
    await app.openBoard();
    await app.addWorkButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/switchyard');

    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.linkIsElsewhere).toContainText(
      '#12 is in quietloop/ledger, which is not on your board.',
    );
    await expect(app.addWork.pickedRepository).toHaveText('Pick a repository');
    await expect(app.addWork.start).toBeDisabled();
    await app.addWork.repository.selectOption('quietloop/switchyard');
    await expect(app.addWork.start).toBeEnabled();
    expect(await api.listWork()).toEqual([]);
  });

  test('offers to add it, looks for it next to the one you are in, and goes on from there', async ({
    app,
    project,
  }) => {
    const ledger = await project.another('ledger');
    await app.openBoard();
    await app.addWorkButton.click();
    await app.addWork.link.fill(OF_LEDGER);
    await expect(app.addWork.putRight).toHaveText('Add it…');

    await app.addWork.putRight.click();
    await expect(app.addRepository.folder).toHaveValue(join(dirname(project.directory), 'ledger'));
    await app.addRepository.add.click();
    await app.trustButton.click();

    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.linkIsElsewhere).toBeHidden();
    await expect(app.addWork.link).toHaveValue(OF_LEDGER);
    await app.addWork.start.click();
    await expect(app.board.row('#12').repository).toHaveText('quietloop/ledger');
    expect(await ledger.worktrees()).toHaveLength(1);
  });
});

test.describe('a link of a repository on the board that takes no work now', () => {
  test('says that you have not trusted it, and offers to ask', async ({ app, project }) => {
    await new TFlowCli(await project.another('ledger')).start('--no-open');
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();

    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.linkIsElsewhere).toContainText(
      '#12 is in quietloop/ledger, which you have not trusted yet.',
    );
    await expect(app.addWork.pickedRepository).toHaveText('Pick a repository');
    await expect(app.addWork.putRight).toHaveText('Trust…');
    await app.addWork.putRight.click();
    await app.trustButton.click();
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.link).toHaveValue(OF_LEDGER);
  });

  test('says that its folder is not there', async ({ app, api, ledger }) => {
    await ledger.project.deleteLocalCopy();
    await expect
      .poll(async () => (await api.repositories()).map(({ standing }) => standing))
      .toEqual(['ready', 'not-there']);
    await app.openBoardIn('switchyard');
    await app.addWorkButton.click();

    await app.addWork.link.fill(OF_LEDGER);

    await expect(app.addWork.linkIsElsewhere).toContainText(
      `#12 is in quietloop/ledger, which is not at ${ledger.project.directory} now.`,
    );
    await expect(app.addWork.start).toBeDisabled();
  });

  test.describe('on the flow you picked', () => {
    test.use({ flows: 'link-for-one.yaml', defaultFlowTakes: 'description' });

    test('says that the flow is not for it, and keeps the flow and the link', async ({
      app,
      ledger: _,
    }) => {
      await app.openBoardIn('switchyard');
      await app.addWorkButton.click();

      await app.addWork.link.fill(OF_LEDGER);

      await expect(app.addWork.linkIsElsewhere).toContainText(
        '#12 is in quietloop/ledger, and the flow Issue is not for that repository.',
      );
      await expect(app.addWork.pickedRepository).toHaveText('Pick a repository');
      await expect(app.addWork.link).toHaveValue(OF_LEDGER);
      await expect(app.addWork.start).toBeDisabled();
    });
  });
});

test.describe('a link that says nothing of a repository', () => {
  test('leaves the repository you are in', async ({ app, ledger: _ }) => {
    await app.openBoardIn('ledger');
    await app.addWorkButton.click();

    await app.addWork.link.fill(TICKET);

    await expect(app.addWork.preview).toContainText('PAY-123');
    await expect(app.addWork.pickedRepository).toHaveText('quietloop/ledger');
    await expect(app.addWork.linkIsElsewhere).toBeHidden();
  });
});
