import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';

// What stands around the session on the page of the work and says what the session says. "It" is the work
// that was spoken of last. The rest of that page has steps of its own.

/** Among other things: the name of the step, and since when. A screen reader hears all of it. */
Then(
  'the timeline says of the step {string}: {string}',
  async (world: TFlowWorld, step: string, words: string) => {
    const { timeline } = (await world.app()).work;
    await expect(timeline.node(step)).toHaveAccessibleName(new RegExp(words));
  },
);

Then('the list of all work says of it {string}', async (world: TFlowWorld, words: string) => {
  const { title } = await world.workNow();
  await expect((await world.app()).work.railItem(title).getByText(words)).toBeVisible();
});

// How the work stands, whatever the page says

Then('the agent is at work', async (world: TFlowWorld) => {
  await expect.poll(async () => (await world.workNow()).state).toBe('working');
});

Then('the agent waits for the human', async (world: TFlowWorld) => {
  await expect.poll(async () => (await world.workNow()).state).toBe('asking');
});
