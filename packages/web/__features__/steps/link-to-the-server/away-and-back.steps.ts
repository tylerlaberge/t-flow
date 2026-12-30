import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The app in the browser while its server is away, and once it is back. `T-Flow stops` is with the steps of
// the status bar.

/** The two banners that stand under the top bar. */
const BANNERS = {
  'Link lost': (app: TFlowApp) => app.linkLost,
  Restored: (app: TFlowApp) => app.restored,
};

async function bannerCalled(world: TFlowWorld, name: string) {
  const [, banner] = Object.entries(BANNERS).find(([known]) => known === name) ?? [];
  if (!banner) throw new Error(`The app has no banner "${name}".`);
  return banner(await world.app());
}

const hasBanner = async (world: TFlowWorld, name: string) => {
  await expect(await bannerCalled(world, name)).toBeVisible();
};

Then('the app has the banner {string}', hasBanner);

Then('the app still has the banner {string}', hasBanner);

/** Asked once the count of the agents is there: what T-Flow says of itself has come then, a restart too. */
Then('the app has no banner {string}', async (world: TFlowWorld, name: string) => {
  await expect((await world.app()).agentsMeter).toBeVisible();
  await expect(await bannerCalled(world, name)).toHaveCount(0);
});

Then(
  'the banner {string} says each of these:',
  async (world: TFlowWorld, name: string, table: DataTable) => {
    const banner = await bannerCalled(world, name);
    for (const [words = ''] of table.raw()) await expect(banner).toContainText(words);
  },
);

Then(
  'the banner {string} does not say {string}',
  async (world: TFlowWorld, name: string, words: string) => {
    const banner = await bannerCalled(world, name);
    await expect(banner).toBeVisible();
    await expect(banner).not.toContainText(words);
  },
);

Given(
  'the human pressed/presses {string} in the banner {string}',
  async (world: TFlowWorld, button: string, name: string) => {
    await (await bannerCalled(world, name)).getByRole('button', { name: button }).click();
  },
);

When('T-Flow is/was started again', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.start();
  expect(server.running).toBe(true);
});

// An app that does not try again by itself: the wait before the next try never ends

async function withStillClock(app: TFlowApp, open: () => Promise<void>): Promise<void> {
  await app.page.clock.install();
  await open();
  await app.page.clock.pauseAt(new Date(Date.now() + 60_000));
}

Given(
  'the human is on the board, in an app whose clock stands still',
  async (world: TFlowWorld) => {
    const app = await world.app();
    await withStillClock(app, () => app.openBoard());
  },
);

Given(
  'the human is on the page of the work, in an app whose clock stands still',
  async (world: TFlowWorld) => {
    const app = await world.app();
    await withStillClock(app, () => app.openWork(world.work));
  },
);

// The box under the session

Then('the human can write in the box to the agent', async (world: TFlowWorld) => {
  await expect((await world.app()).work.session.composer).toBeEnabled();
});

Then('the human cannot write in the box to the agent', async (world: TFlowWorld) => {
  await expect((await world.app()).work.session.composer).toBeDisabled();
});
