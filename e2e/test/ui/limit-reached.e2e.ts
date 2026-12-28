import type { ReachedLimit } from '../../testers/agent/puppet-agent.js';
import { expect, test } from '../../testers/fixtures.js';

// When a limit of the Claude plan is reached, the board says what each agent waits for. It asks
// nothing of the human: the agents go on by themselves once the limit has reset.

test.use({ agentLimit: 1 });

/** The 5-hour limit, reached now, that resets this many seconds from now. */
const resetsIn = (seconds: number): ReachedLimit => ({
  which: '5-hour',
  resetsAt: new Date(Date.now() + seconds * 1000).toISOString(),
});

test.describe('a limit that is reached, on the board', () => {
  test('the rows say what they wait for, and nothing needs the human', async ({
    app,
    works,
    agents,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    await works.add('CSV export for the delivery log');
    await app.openBoard();

    await agents.of(first).reachesLimit(resetsIn(3 * 60 * 60));

    await expect(
      app.board.rowIn('In flight', 'Rate-limit the events API per API key').row,
    ).toContainText('Waits for your 5-hour Claude limit to reset.');
    await expect(app.board.rowIn('In flight', 'CSV export for the delivery log').row).toContainText(
      'Starts when your 5-hour Claude limit resets.',
    );
    await expect(app.attention).toHaveText('All clear');
  });

  test('the row moves on by itself when the limit resets', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openBoard();
    const { row } = app.board.row('Rate-limit the events API per API key');

    await agents.of(work).reachesLimit(resetsIn(3));

    await expect(row).toContainText('Waits for your 5-hour Claude limit to reset.');
    await expect(row).not.toContainText('Waits for your 5-hour Claude limit to reset.');
  });
});

test.describe('a limit that is reached, in the session of an agent', () => {
  test('is marked when it is reached, and when it has reset', async ({ app, works, agents }) => {
    const work = await works.add();
    await app.openWork(work);

    await agents.of(work).reachesLimit(resetsIn(3));

    await expect(
      app.work.session.marker('Your 5-hour Claude limit was reached · the agent waits'),
    ).toBeVisible();
    await expect(
      app.work.session.marker('Your Claude limit has reset · the agent goes on'),
    ).toBeVisible();
  });
});
