import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';

// How full the context of an agent is, in the head of the page of its work.

Then(
  'the head of the page says of the context {string}',
  async (world: TFlowWorld, words: string) => {
    await expect((await world.app()).work.context).toHaveText(words);
  },
);

Then('the head of the page says nothing of the context', async (world: TFlowWorld) => {
  const { work } = await world.app();
  await expect(work.title).toBeVisible();
  await expect(work.context).toBeHidden();
});
