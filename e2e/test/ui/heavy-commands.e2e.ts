import { expect, test } from '../../testers/fixtures.js';

// When the settings limit how many heavy commands run at once, the status bar says how many run
// and how many wait, and the row of a waiting agent says what it waits for.

test.use({ heavy: { limit: 1, commands: ['check all'] } });

test.describe('heavy commands, on the board', () => {
  test('the status bar counts the ones that run and the ones that wait', async ({
    app,
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await app.openBoard();
    await expect(app.heavyCommands).toHaveText('heavy 0/1');

    await agents.of(first).shell('check all unit');
    await expect(app.heavyCommands).toHaveText('heavy 1/1');
    await agents.of(second).shell('check all types');
    await expect(app.heavyCommands).toHaveText('heavy 1/1 · 1 waiting');

    checks.end('unit');
    await expect(app.heavyCommands).toHaveText('heavy 1/1');
  });

  test('the row of an agent whose command waits says so', async ({
    app,
    works,
    agents,
    checks,
  }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');
    await agents.of(first).shell('check all unit');
    await expect.poll(() => checks.running()).toEqual(['unit']);
    await app.openBoard();

    await agents.of(second).shell('check all types');

    await expect(app.board.row('CSV export for the delivery log').row).toContainText(
      'Waits for a turn to run check all types. 1 of 1 is running.',
    );
  });
});
