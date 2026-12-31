import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { decisionButton } from '../gates/decision-buttons';
import { expectWhollyInView } from './in-view';

// What a small window has no room to say in words, and where the human still has it.

Then(
  'the pill in the top bar is wholly in view, and is read out as {string}',
  async (world: TFlowWorld, words: string) => {
    const { attention } = await world.app();
    await expectWhollyInView(attention);
    await expect(attention).toHaveAccessibleName(words);
  },
);

/** In words that can be seen, and in one line: `Plan · Approve the plan`. */
Then('the head of the page names the step {string}', async (world: TFlowWorld, step: string) => {
  const { page } = await world.app();
  const head = page.getByRole('main').getByRole('group', { name: 'This work' });
  await expectWhollyInView(head.getByText(step, { exact: true }));
});

Then('the head of the page does not show the branch', async (world: TFlowWorld) => {
  const { work } = await world.app();
  await expect(work.title).toBeVisible();
  await expect(work.branch).toBeHidden();
});

Then(
  'the button {string} under the handoff, when pointed at, says {string}',
  async (world: TFlowWorld, name: string, words: string) => {
    const button = decisionButton(await world.app(), name);
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('title', words);
  },
);
