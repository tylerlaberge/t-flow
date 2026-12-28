import { expect, test } from '../../testers/fixtures.js';
import { TFlowServer } from '../../testers/server/t-flow-server.js';
import { TFlowApp } from '../../testers/ui/t-flow-app.js';

// The app works only in a browser that was given the key, by the address that `t-flow start`
// opens. Any other page says what is missing and how to get it, and shows nothing of the work.

test.describe('a browser that does not have the key', () => {
  test('is told how to open T-Flow with it, and is shown no board', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.loseKey();

    await app.visit('/');

    await expect(app.noKey.getByRole('heading')).toHaveText('This page has no key.');
    await expect(app.noKey).toContainText('t-flow status');
    await expect(app.page.getByText(work.title)).toBeHidden();
    await expect(app.addWorkButton).toBeHidden();
    await expect(app.linkLost).toBeHidden();
  });

  test('is told so on every address of the app', async ({ app, works }) => {
    const work = await works.add();
    await app.loseKey();

    await app.visit(`/work/${work.id}`);
    await expect(app.noKey).toBeVisible();

    await app.visit('/flows');
    await expect(app.noKey).toBeVisible();
  });

  test('shows the work by itself once the address with the key was opened in another tab', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');
    await app.loseKey();
    await app.visit('/');
    await expect(app.noKey).toBeVisible();

    await app.takeKey();

    await expect(app.board.row(work.title).row).toBeVisible();
    await expect(app.noKey).toBeHidden();
  });
});

test.describe('the address that t-flow start opens', () => {
  test('shows the board, and keeps no key in the address', async ({ app, works, server }) => {
    const work = await works.addAt('Approve the plan');
    await app.loseKey();

    await app.openWithKey();

    await expect(app.board.row(work.title).row).toBeVisible();
    expect(app.page.url()).toBe(`${server.url}/`);
  });

  test('is needed once: a reload, and another address, work without it', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.loseKey();
    await app.openWithKey();

    await app.page.reload();
    await expect(app.board.row(work.title).row).toBeVisible();
    await app.openWork(work);

    await expect(app.work.handoff.approve).toBeEnabled();
  });
});

test.describe('the address that t-flow start opens the browser with', () => {
  test.use({ opensBrowser: true });

  test('shows the board, though it holds a pass and not the key', async ({
    app,
    works,
    project,
    server,
  }) => {
    const work = await works.addAt('Approve the plan');
    await app.loseKey();
    await expect.poll(() => project.addressesOpened()).toHaveLength(1);
    const [opened = ''] = await project.addressesOpened();

    await app.page.goto(opened);

    await expect(app.board.row(work.title).row).toBeVisible();
    expect(app.page.url()).toBe(`${server.url}/`);
    expect(opened).not.toContain(server.key);
  });
});

test.describe('a page that is open', () => {
  test('works again after the server restarted', async ({ app, api, works, server }) => {
    const work = await works.addAt('Approve the plan');
    await app.loseKey();
    await app.openWithKey();
    await app.openWork(work);

    await server.crashAndRestart();
    await expect(app.linkLost).toBeHidden();
    await app.work.handoff.approve.click();

    await expect.poll(async () => (await api.work(work.id)).step).toBe('Write the tests first');
  });

  test('says that it has no key once the server has another', async ({
    app,
    works,
    server,
    project,
  }) => {
    const work = await works.addAt('Approve the plan');
    await app.openBoard();
    await expect(app.board.row(work.title).row).toBeVisible();
    await server.stop();
    await project.delete('.git/t-flow/key');

    await server.start();

    await expect(app.noKey).toBeVisible();
    await expect(app.page.getByText(work.title)).toBeHidden();
  });

  test('says so when an action is refused for want of it', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);
    await expect(app.work.handoff.approve).toBeEnabled();
    await app.loseKey();

    await app.work.handoff.approve.click();

    await expect(app.noKey).toBeVisible();
  });
});

test.describe('two repositories open in one browser', () => {
  test('keep a key each', async ({ app, page, works, project, server }) => {
    const work = await works.addAt('Approve the plan');
    await project.commitEverything();
    const otherServer = new TFlowServer(await project.clone(), { allowBypass: false });
    await otherServer.start();
    const other = new TFlowApp(page, otherServer);
    await app.loseKey();

    await app.openWithKey();
    await other.openWithKey();
    await expect(other.board.emptyHeading).toBeVisible();
    await app.openBoard();

    await expect(app.board.row(work.title).row).toBeVisible();
    expect(otherServer.url).not.toBe(server.url);
    await otherServer.shutDown();
  });
});
