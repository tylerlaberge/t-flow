import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';

// The notifications of the browser. A stand-in takes them down, since the browser of the scenarios shows none,
// and it says whether the human looks at the page.

/** Once this is done the app has read all the work there is, so that what comes after it is news. */
async function openBoard(world: TFlowWorld, away: boolean): Promise<void> {
  const app = await world.app();
  await app.watchNotifications({ away });
  await app.openBoard();
  await expect(app.attention).toBeVisible();
}

Given('the human has the board open, and is in another window', (world: TFlowWorld) =>
  openBoard(world, true),
);

Given('the human has the board open, and looks at it', (world: TFlowWorld) =>
  openBoard(world, false),
);

Given('the human turned to another window', async (world: TFlowWorld) => {
  await (await world.app()).turnAway();
});

Then(
  'the browser notifies the human of this, and of nothing else:',
  async (world: TFlowWorld, table: DataTable) => {
    const app = await world.app();
    const raised = table.hashes().map(({ title, text }) => ({ title, body: text }));
    await expect.poll(() => app.notifications()).toEqual(raised);
  },
);

/** The app raises one before it draws the change. So this is asked once that is there to be seen. */
Then('the browser has notified the human of nothing', async (world: TFlowWorld) => {
  expect(await (await world.app()).notifications()).toEqual([]);
});
