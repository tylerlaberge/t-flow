import { rm } from 'node:fs/promises';
import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { RestoredBanner } from './restored-banner';

// What a restart leaves for the human to see. `T-Flow is killed, and starts again` is a step that the features
// of the server use too, and the banner "Restored" is with the steps of the link.

/** As when somebody deleted their folders while T-Flow was away. */
When(
  'T-Flow is killed, and starts again where these have lost their worktrees:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api, server } = await world.tFlow();
    const ids = table.raw().map(([title = '']) => world.work.called(title));
    const folders = await Promise.all(ids.map(async (id) => (await api.work(id)).worktree));
    await server.kill();
    for (const folder of folders) {
      if (folder === null) throw new Error('A piece of work here never had a worktree.');
      await rm(folder, { recursive: true });
    }
    await server.start();
  },
);

Then('the session says that the server stopped', async (world: TFlowWorld) => {
  await expect((await world.app()).work.session.marker(/^The server stopped/)).toBeVisible();
});

// The words of the banner, by itself

Given('a restart after which {}', (world: TFlowWorld, what: string) => {
  world.its(RestoredBanner).isAfter(what);
});

When('the app draws the banner "Restored"', (world: TFlowWorld) =>
  world.its(RestoredBanner).open(),
);

Then('it says {string} there', (world: TFlowWorld, words: string) => {
  expectThat(world.its(RestoredBanner).words).toContain(words);
});

Given(
  'the app drew the banner "Restored", and the human dismissed it',
  async (world: TFlowWorld) => {
    const banner = world.its(RestoredBanner);
    await banner.open();
    expectThat(banner.words).toContain('Restored');
    banner.dismiss();
  },
);

When('that app loses its link to T-Flow for a moment, and has it again', (world: TFlowWorld) =>
  world.its(RestoredBanner).losesItsLinkForAMoment(),
);

Then('it is linked, and draws no banner', (world: TFlowWorld) => {
  const banner = world.its(RestoredBanner);
  expectThat(banner.isLinked).toBe(true);
  expectThat(banner.words).toBe('');
});
