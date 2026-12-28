import { expect, test } from '../../testers/fixtures.js';

// The status bar says what agents may do without asking, on every view. The setting comes from a
// file of the repository, so the human sees which one is in force without opening it, and
// `bypass`, under which nothing is checked, stands out.

/** An amber of the design's own, which means that something wants the human's eye. */
const WARNING = 'rgb(255, 194, 61)';

test.describe('what agents may do without asking, in the status bar', () => {
  test.use({ agentPermissions: 'auto' });

  test('is named as the settings name it, and explained to a pointer that rests on it', async ({
    app,
  }) => {
    await app.openBoard();

    await expect(app.permissions).toHaveText('permissions auto');
    await expect(app.permissions).toHaveAttribute('title', /auto mode finds safe/);
    await expect(app.permissions.getByText('auto', { exact: true })).not.toHaveCSS(
      'color',
      WARNING,
    );
  });

  test('is there on a piece of work and on the flows too', async ({ app, works }) => {
    const work = await works.add();

    await app.openWork(work);
    await expect(app.permissions).toHaveText('permissions auto');

    await app.openFlows();
    await expect(app.permissions).toHaveText('permissions auto');
  });

  test('is not shown while the link is lost: the next server may be started otherwise', async ({
    app,
    server,
  }) => {
    await app.openBoard();
    await expect(app.permissions).toBeVisible();

    await server.stop();

    await expect(app.statusBar).toContainText('LINK LOST');
    await expect(app.permissions).toBeHidden();
  });
});

test.describe('agents that run with no permission checks', () => {
  test.use({ agentPermissions: 'bypass', allowBypass: true });

  test('are warned of in the status bar', async ({ app }) => {
    await app.openBoard();

    await expect(app.permissions).toHaveText('permissions bypass');
    await expect(app.permissions).toHaveAttribute('title', /no permission checks/);
    await expect(app.permissions.getByText('bypass', { exact: true })).toHaveCSS('color', WARNING);
  });

  test.describe('in a narrow window, with everything else the bar holds', () => {
    test.use({
      viewport: { width: 1000, height: 800 },
      heavy: { limit: 1, commands: ['check all'] },
    });

    test('are still warned of', async ({ app, agents, works, checks }) => {
      await agents.of(await works.add('Run the unit tests')).shell('check all unit');
      await expect.poll(() => checks.running()).toEqual(['unit']);
      await agents.of(await works.add('Check the types')).shell('check all types');
      const resetsAt = new Date(Date.now() + 3 * 3_600_000).toISOString();
      await agents.planUses({
        fiveHour: { percent: 28, resetsAt },
        week: { percent: 40, resetsAt },
      });

      await app.openBoard();

      await expect(app.heavyCommands).toHaveText('heavy 1/1 · 1 waiting');
      await expect(app.permissions).toHaveText('permissions bypass');
      await expect(app.permissions).toBeInViewport({ ratio: 1 });
      expect(await app.scrollsSideways()).toBe(false);
    });
  });
});
