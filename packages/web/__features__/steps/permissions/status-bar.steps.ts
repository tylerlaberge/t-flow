import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';

// What agents may do without asking, which the bar at the bottom of every view says.

/** An amber of the design's own, which means that something wants the human's eye. */
const WARNING = 'rgb(255, 194, 61)';

const HOURS = 3_600_000;

Given('the settings give agents the permissions "auto"', (world: TFlowWorld) => {
  world.startsWith({ permissions: 'auto' });
});

/** The file alone cannot: T-Flow would not start. */
Given(
  'the settings give agents the permissions "bypass", and whoever starts T-Flow allows it',
  (world: TFlowWorld) => {
    world.startsWith({ permissions: 'bypass', allowBypass: true });
  },
);

Then('the status bar says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await world.app()).permissions).toHaveText(words);
});

Then('a pointer that rests on it is told {string}', async (world: TFlowWorld, words: string) => {
  const said = await (await world.app()).permissions.getAttribute('title');
  expect(said).toContain(words);
});

const colorOf = async (world: TFlowWorld, word: string) =>
  (await world.app()).permissions.getByText(word, { exact: true });

Then(
  '{string} is drawn there in the color of a warning',
  async (world: TFlowWorld, word: string) => {
    await expect(await colorOf(world, word)).toHaveCSS('color', WARNING);
  },
);

Then(
  '{string} is not drawn there in the color of a warning',
  async (world: TFlowWorld, word: string) => {
    await expect(await colorOf(world, word)).not.toHaveCSS('color', WARNING);
  },
);

// While the server is away

When('T-Flow stops/stopped', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.stop();
  expect(server.running).toBe(false);
});

Then(
  'the status bar says {string}, and names no permissions',
  async (world: TFlowWorld, words: string) => {
    const { statusBar, permissions } = await world.app();
    await expect(statusBar.getByText(words)).toBeVisible();
    await expect(permissions).toBeHidden();
  },
);

// All that the bar can hold

Given(
  'only {int} command that begins with {string} may run at once',
  (world: TFlowWorld, limit: number, command: string) => {
    world.startsWith({ heavy: { limit, commands: [command] } });
  },
);

/** The first runs until the scenario ends, and so the second waits for its turn as long. */
Given(
  'an agent runs "check all unit", and another waits to run "check all types"',
  async (world: TFlowWorld) => {
    const { project, agents, works } = await world.tFlow();
    await agents.of(await works.add('Run the unit tests')).shell('check all unit');
    await expect.poll(() => project.slowChecks.running()).toEqual(['unit']);
    await agents.of(await works.add('Check the types')).shell('check all types');
  },
);

Given(
  'Claude said that {int}% of the 5-hour limit is used, and {int}% of the weekly one',
  async (world: TFlowWorld, fiveHour: number, week: number) => {
    const { agents } = await world.tFlow();
    const resetsAt = new Date(Date.now() + 3 * HOURS).toISOString();
    await agents.planUses({
      fiveHour: { percent: fiveHour, resetsAt },
      week: { percent: week, resetsAt },
    });
  },
);

Then('the status bar says of heavy commands {string}', async (world: TFlowWorld, words: string) => {
  await expect((await world.app()).heavyCommands).toHaveText(words);
});

Then('all that it says of the permissions is in view', async (world: TFlowWorld) => {
  await expect((await world.app()).permissions).toBeInViewport({ ratio: 1 });
});
