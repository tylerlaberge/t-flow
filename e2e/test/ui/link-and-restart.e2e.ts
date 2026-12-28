import { expect, test } from '../../testers/fixtures.js';

// The app outlives its server. When the server cannot be reached the app keeps showing the last
// picture, says the link is lost, and tries again by itself. When the server is back with the
// work an earlier one left, the app says what was restored, and that nothing was lost.

test.describe('when the server stops', () => {
  test('the app says the link is lost, and how to bring the server back', async ({
    app,
    works,
    server,
  }) => {
    await works.addAt('Approve the plan');
    await app.openBoard();
    await expect(app.statusBar).toContainText('LINKED');

    await server.stop();

    await expect(app.linkLost).toContainText("Can't reach the T-Flow server");
    await expect(app.linkLost).toContainText('start it again with t-flow start');
    await expect(app.linkLost).toContainText('every agent picks up where it left off');
    await expect(app.statusBar).toContainText('LINK LOST');
  });

  test('the board keeps showing the work as it last was', async ({ app, works, server }) => {
    const work = await works.addAt('Approve the plan');
    await app.openBoard();
    await expect(app.board.row(work.title).row).toBeVisible();

    await server.stop();

    await expect(app.linkLost).toBeVisible();
    await expect(app.board.rowIn('Needs you', work.title).row).toContainText('Approve the plan');
  });

  test('nothing can be acted on until the link is back', async ({ app, works, server }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);
    await expect(app.work.handoff.approve).toBeEnabled();

    await server.stop();

    await expect(app.linkLost).toBeVisible();
    await expect(app.work.handoff.approve).toBeDisabled();
    await expect(app.work.session.composer).toBeDisabled();
    await expect(app.addWorkButton).toBeDisabled();
  });
});

test.describe('when the server is back', () => {
  test('the app links up again by itself, and the banner goes', async ({ app, works, server }) => {
    await works.addAt('Approve the plan');
    await app.openBoard();
    await server.stop();
    await expect(app.linkLost).toBeVisible();

    await server.start();

    await expect(app.linkLost).toBeHidden();
    await expect(app.statusBar).toContainText('LINKED');
  });

  test('Retry now links up without waiting', async ({ app, works, server }) => {
    await works.addAt('Approve the plan');
    // The app tries again by itself every second or two. Its clock stands still from here on, so that
    // never comes: what links it up is the button.
    await app.page.clock.install();
    await app.openBoard();
    await app.page.clock.pauseAt(new Date(Date.now() + 60_000));
    await server.stop();
    await expect(app.linkLost).toBeVisible();
    await server.start();
    await expect(app.linkLost).toBeVisible();

    await app.linkLost.getByRole('button', { name: 'Retry now' }).click();

    await expect(app.linkLost).toBeHidden();
  });

  test('says what was restored, and that nothing was lost', async ({
    app,
    works,
    agents,
    server,
  }) => {
    await works.addAt('Approve the plan');
    await works.addAt('Implement', { description: 'CSV export for the delivery log' });
    const midCommand = await works.addAt('Implement', { description: 'Bump Node to 22' });
    await agents.of(midCommand).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });
    await app.openBoard();

    await server.crashAndRestart();

    await expect(app.restored).toContainText('Nothing was lost.');
    await expect(app.restored).toContainText('1 agent resumed from its last saved step');
    await expect(app.restored).toContainText('1 gate is still open');
    await expect(app.restored).toContainText(
      '1 agent waits for you: it was in the middle of a command.',
    );
  });

  test('the banner can be dismissed, and stays away', async ({ app, works, server }) => {
    await works.addAt('Implement');
    await app.openBoard();
    await server.crashAndRestart();
    await expect(app.restored).toBeVisible();

    await app.restored.getByRole('button', { name: 'Dismiss' }).click();
    await app.page.reload();

    await expect(app.board.section('In flight')).toBeVisible();
    // The banner is drawn from the project, as this name is: only now would it be there.
    await expect(app.repository).toHaveText('quietloop/switchyard');
    await expect(app.restored).toBeHidden();
  });

  test('a dismissed banner is back when the server restarts again', async ({
    app,
    works,
    server,
  }) => {
    await works.addAt('Implement');
    await app.openBoard();
    await server.crashAndRestart();
    await app.restored.getByRole('button', { name: 'Dismiss' }).click();
    await expect(app.restored).toBeHidden();

    await server.crashAndRestart();

    await expect(app.restored).toContainText('Nothing was lost.');
  });

  test('the banner is there for an app opened after the restart, too', async ({
    app,
    works,
    server,
  }) => {
    await works.addAt('Implement');
    await server.crashAndRestart();

    await app.openBoard();

    await expect(app.restored).toContainText('Nothing was lost.');
  });

  test('a first start shows no such banner', async ({ app, works }) => {
    await works.addAt('Implement');

    await app.openBoard();

    await expect(app.board.section('In flight')).toBeVisible();
    // The banner is drawn from the project, as this name is: only now would it be there.
    await expect(app.repository).toHaveText('quietloop/switchyard');
    await expect(app.restored).toBeHidden();
  });
});

test.describe('work that was restored', () => {
  test('an agent that resumed carries a Resumed tag, and works on', async ({
    app,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await app.openBoard();

    await server.crashAndRestart();

    const row = app.board.rowIn('In flight', work.title);
    await expect(row.row).toContainText('Resumed');
    await agents.of(work).says('Carrying on with the replay service.');
    await expect(row.row).toContainText('Carrying on with the replay service.');
  });

  test('an agent cut off in a command is in Needs you, asking whether to run it again', async ({
    app,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });
    await app.openBoard();

    await server.crashAndRestart();

    const row = app.board.rowIn('Needs you', work.title);
    await expect(row.stateMark('Interrupted when the server stopped')).toBeVisible();
    await expect(row.turn('You')).toBeVisible();
    await expect(row.row).toContainText('Interrupted · Implement');
    await expect(row.row).toContainText(
      'Was running Bash docker build -t switchyard:dev . when the server stopped. Run it again?',
    );
  });

  test('Resume on its row sets it going', async ({ app, works, agents, server }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });
    await app.openBoard();
    await server.crashAndRestart();

    await app.board.row(work.title).action('Resume').click();

    await expect(app.board.rowIn('In flight', work.title).turn('Agent')).toBeVisible();
  });

  test('its session marks the stop, and shows the command as cut off', async ({
    app,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'docker build -t switchyard:dev .' });
    await server.crashAndRestart();

    await app.openWork(work);

    await expect(app.work.session.marker(/^The server stopped/)).toBeVisible();
    await expect(app.work.session.toolLine('Bash docker build -t switchyard:dev .')).toContainText(
      'interrupted',
    );
  });

  test('a session opened before the crash is whole after it', async ({
    app,
    works,
    agents,
    server,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).says('Implementing against the approved tests.');
    await app.openWork(work);
    await expect(app.work.session.log).toContainText('Implementing against the approved tests.');

    await server.crashAndRestart();
    await agents.of(work).says('Carrying on with the replay service.');

    await expect(app.work.session.log).toContainText('Implementing against the approved tests.');
    await expect(app.work.session.marker(/^The server stopped/)).toBeVisible();
    await expect(app.work.session.log).toContainText('Carrying on with the replay service.');
  });
});
