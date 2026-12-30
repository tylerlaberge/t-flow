import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';

// The words of the Handoff tab around what was handed over.

/** The line over its title. */
Then('the last handoff is headed {string}', async (world: TFlowWorld, words: string) => {
  const { lastHandoff } = (await world.app()).work.handoff;
  await expect(lastHandoff.getByText(words, { exact: true })).toBeVisible();
});

Then(
  'beside the button "Mark as done" it says {string}',
  async (world: TFlowWorld, words: string) => {
    const { panel, handoff } = (await world.app()).work;
    const decision = panel.getByRole('group', { name: 'Your decision' });
    await expect(handoff.markAsDone).toBeVisible();
    await expect(decision.getByRole('paragraph')).toHaveText(words);
  },
);
