import { expect, test } from '../../testers/fixtures.js';

// Agents can be paused from the board: each from its own row, or all of them with one press in the
// top bar. What is paused is resumed the same two ways.

test.describe('the Pause button of a row', () => {
  test('shows without pointing at the row, for each agent at work', async ({ app, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await app.openBoard();
    await expect(app.board.row(second.title).row).toBeVisible();

    await app.wordmark.hover();

    expect(await app.board.row(first.title).shows('Pause the agent')).toBe(true);
    expect(await app.board.row(second.title).shows('Pause the agent')).toBe(true);
  });

  test('pauses that agent, and no other', async ({ app, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await app.openBoard();

    await app.board.row(first.title).action('Pause the agent').click();

    await expect(app.board.row(first.title).turn('Paused')).toBeVisible();
    await expect(app.board.row(first.title).action('Resume')).toBeVisible();
    await expect(app.board.row(second.title).turn('Agent')).toBeVisible();
  });

  test('stands beside Answer on the row of an agent that asks', async ({ app, works, agents }) => {
    const work = await works.add('CSV export for the delivery log');
    await agents.of(work).asks('Which delimiter?', ['Comma', 'Tab']);
    await app.openBoard();
    const row = app.board.row(work.title);
    await expect(row.open('Answer')).toBeVisible();
    expect(await row.shows('Pause the agent')).toBe(true);

    await row.action('Pause the agent').click();

    await expect(app.board.rowIn('In flight', work.title).turn('Paused')).toBeVisible();
  });

  test('is on no row whose agent is not at work: a gate, a failure', async ({
    app,
    works,
    agents,
  }) => {
    const gate = await works.addAt('Approve the plan');
    const failed = await works.add('CSV export for the delivery log');
    await agents.of(failed).fails('API error 529: overloaded.');

    await app.openBoard();

    await expect(app.board.row(gate.title).open('Review')).toBeVisible();
    await expect(app.board.row(gate.title).action('Pause the agent')).toHaveCount(0);
    await expect(app.board.row(failed.title).action('Pause the agent')).toHaveCount(0);
  });

  test.describe('in the queue', () => {
    test.use({ agentLimit: 1 });

    test('holds the work back, beside Start now', async ({ app, works }) => {
      await works.add('Rate-limit the events API per API key');
      const queued = await works.add('CSV export for the delivery log');
      await app.openBoard();
      const row = app.board.row(queued.title);
      await expect(row.action('Start now')).toBeAttached();

      await row.action('Pause the work').click();

      await expect(row.turn('Paused')).toBeVisible();
    });
  });
});

test.describe('Pause all', () => {
  test('pauses every agent in one press, and gives way to Resume all', async ({
    app,
    works,
    agents,
  }) => {
    const working = await works.add('Rate-limit the events API per API key');
    const asking = await works.add('CSV export for the delivery log');
    await agents.of(asking).asks('Which delimiter?', ['Comma', 'Tab']);
    await app.openBoard();

    await app.pauseAll.click();

    await expect(app.board.rowIn('In flight', working.title).turn('Paused')).toBeVisible();
    await expect(app.board.rowIn('In flight', asking.title).turn('Paused')).toBeVisible();
    await expect(app.agentsMeter).toHaveText('0/4');
    await expect(app.pauseAll).toBeHidden();
    await expect(app.resumeAll).toBeVisible();
  });

  test('is in the top bar, so it is there on every view', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await app.openFlows();
    await expect(app.pauseAll).toBeVisible();
    await app.openWork(work);
    await app.pauseAll.click();

    await expect(app.resumeAll).toBeVisible();
    await app.openBoard();
    await expect(app.board.row(work.title).turn('Paused')).toBeVisible();
  });

  test('says what it will do before it is pressed', async ({ app, works }) => {
    await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');

    await app.openBoard();

    await expect(app.pauseAll).toHaveAccessibleDescription(
      'Pauses 2 pieces of work: their agents stop where they are, and go on when you resume them.',
    );
  });

  test('is not there while no agent has anything to do', async ({ app, works }) => {
    await works.addAt('Approve the plan');
    await app.openBoard();
    await expect(app.attention).toHaveText('1 needs you');

    await expect(app.pauseAll).toBeHidden();
    await expect(app.resumeAll).toBeHidden();
  });
});

test.describe('Resume all', () => {
  test('sets every paused agent going again', async ({ app, api, works }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await api.pauseAll();
    await app.openBoard();

    await app.resumeAll.click();

    await expect(app.board.row(first.title).turn('Agent')).toBeVisible();
    await expect(app.board.row(second.title).turn('Agent')).toBeVisible();
    await expect(app.resumeAll).toBeHidden();
    await expect(app.pauseAll).toBeVisible();
  });

  test('stands beside Pause all while some are paused and some are not', async ({
    app,
    api,
    works,
  }) => {
    const paused = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await api.pause(paused.id);

    await app.openBoard();

    await expect(app.pauseAll).toBeVisible();
    await expect(app.resumeAll).toBeVisible();
  });
});

test.describe('at the narrowest width the app is made for', () => {
  test.use({ viewport: { width: 1000, height: 800 } });

  test('both buttons fit in the top bar', async ({ app, api, works }) => {
    const paused = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await works.addAt('Approve the plan', { description: 'Bump Node to 22' });
    await api.pause(paused.id);

    await app.openBoard();

    await expect(app.resumeAll).toBeInViewport({ ratio: 1 });
    await expect(app.addWorkButton).toBeInViewport({ ratio: 1 });
    expect(await app.scrollsSideways()).toBe(false);
  });
});
