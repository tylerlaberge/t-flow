import type { LimitUsage } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// Agents count against the limits of the human's Claude plan: one over five hours, one over the
// week. The status bar shows how much of each is used and when it starts again, on every view.
// How full one agent's context is belongs to its own work, and is shown there.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** A limit used this far, that resets this long from now, with half a minute to spare. */
const used = (percent: number, resetsIn: number): LimitUsage => ({
  percent,
  resetsAt: new Date(Date.now() + resetsIn + MINUTE / 2).toISOString(),
});

test.describe('the limits of the Claude plan, in the status bar', () => {
  test('say how much of the five hours and of the week is used, and when each resets', async ({
    app,
    agents,
  }) => {
    await agents.planUses({ fiveHour: used(28, 3 * HOUR), week: used(40, 39 * HOUR) });

    await app.openBoard();

    await expect(app.limit('5-hour limit')).toContainText('5h');
    await expect(app.limit('5-hour limit')).toContainText('28%');
    await expect(app.limit('5-hour limit')).toContainText('resets in 3h 00m');
    await expect(app.limit('Weekly limit')).toContainText('week');
    await expect(app.limit('Weekly limit')).toContainText('40%');
    await expect(app.limit('Weekly limit')).toContainText('resets in 1d 15h');
  });

  test('move by themselves while the page is open', async ({ app, agents }) => {
    await agents.planUses({ fiveHour: used(28, 3 * HOUR), week: used(40, 39 * HOUR) });
    await app.openBoard();
    await expect(app.limit('5-hour limit')).toContainText('28%');

    await agents.planUses({ fiveHour: used(31, 3 * HOUR), week: used(41, 39 * HOUR) });

    await expect(app.limit('5-hour limit')).toContainText('31%');
    await expect(app.limit('Weekly limit')).toContainText('41%');
  });

  test('are there on a piece of work and on the flows too', async ({ app, agents, works }) => {
    await agents.planUses({ fiveHour: used(28, 3 * HOUR), week: used(40, 39 * HOUR) });
    const work = await works.add();

    await app.openWork(work);
    await expect(app.limit('5-hour limit')).toContainText('28%');

    await app.openFlows();
    await expect(app.limit('5-hour limit')).toContainText('28%');
  });

  test('warn from three quarters on that a limit runs low', async ({ app, agents }) => {
    await agents.planUses({ fiveHour: used(75, 2 * HOUR), week: used(74, 39 * HOUR) });

    await app.openBoard();

    await expect(app.limit('5-hour limit')).toHaveAttribute(
      'aria-valuetext',
      '75% used, running low, resets in 2h 00m',
    );
    await expect(app.limit('Weekly limit')).toHaveAttribute(
      'aria-valuetext',
      '74% used, resets in 1d 15h',
    );
  });

  test('say so when a limit is reached', async ({ app, agents }) => {
    await agents.planUses({ fiveHour: used(100, 42 * MINUTE), week: used(60, 39 * HOUR) });

    await app.openBoard();

    await expect(app.limit('5-hour limit')).toContainText('limit reached');
    await expect(app.limit('5-hour limit')).toContainText('resets in 42m');
  });

  test('show one alone when Claude knows only that one', async ({ app, agents }) => {
    await agents.planUses({ fiveHour: null, week: used(40, 39 * HOUR) });

    await app.openBoard();

    await expect(app.limit('Weekly limit')).toContainText('40%');
    await expect(app.limit('5-hour limit')).toBeHidden();
  });

  test('go when there is no plan any more, as with an API key', async ({ app, agents }) => {
    await agents.planUses({ fiveHour: used(28, 3 * HOUR), week: used(40, 39 * HOUR) });
    await app.openBoard();
    await expect(app.limit('5-hour limit')).toBeVisible();

    await agents.planUses(null);

    await expect(app.limit('5-hour limit')).toBeHidden();
    await expect(app.limit('Weekly limit')).toBeHidden();
  });

  test('are not shown while the link is lost, since they may have moved', async ({
    app,
    agents,
    server,
  }) => {
    await agents.planUses({ fiveHour: used(28, 3 * HOUR), week: used(40, 39 * HOUR) });
    await app.openBoard();
    await expect(app.limit('5-hour limit')).toBeVisible();

    await server.stop();

    await expect(app.statusBar).toContainText('LINK LOST');
    await expect(app.limit('5-hour limit')).toBeHidden();
  });

  test.describe('in a narrow window', () => {
    test.use({ viewport: { width: 1000, height: 800 } });

    test('both still fit', async ({ app, agents }) => {
      await agents.planUses({ fiveHour: used(28, 3 * HOUR), week: used(40, 39 * HOUR) });

      await app.openBoard();

      await expect(app.limit('5-hour limit')).toBeInViewport({ ratio: 1 });
      await expect(app.limit('Weekly limit')).toBeInViewport({ ratio: 1 });
      expect(await app.scrollsSideways()).toBe(false);
    });
  });
});

test.describe('the context of an agent, on its work', () => {
  test('is in the header: how full it is', async ({ app, works, agents }) => {
    const work = await works.add();
    await agents.of(work).fillsContext({ tokens: 230_000, window: 1_000_000 });

    await app.openWork(work);

    await expect(app.work.context).toContainText('ctx 23%');
  });

  test('moves by itself, and falls when the agent makes room', async ({ app, works, agents }) => {
    const work = await works.add();
    await agents.of(work).fillsContext({ tokens: 810_000, window: 1_000_000 });
    await app.openWork(work);
    await expect(app.work.context).toContainText('ctx 81%');

    await agents.of(work).fillsContext({ tokens: 60_000, window: 1_000_000 });

    await expect(app.work.context).toContainText('ctx 6%');
  });

  test('is in Details in tokens too', async ({ app, works, agents }) => {
    const work = await works.add();
    await agents.of(work).fillsContext({ tokens: 230_000, window: 1_000_000 });

    await app.openWork(work, 'details');

    await expect(app.work.fact('Context')).toContainText('23%');
    await expect(app.work.fact('Context')).toContainText('230k of 1M tokens');
  });

  test('is not known until the agent has said it', async ({ app, works }) => {
    const work = await works.add();

    await app.openWork(work, 'details');

    await expect(app.work.fact('Context')).toHaveText('not known yet');
    await expect(app.work.context).toBeHidden();
  });
});
