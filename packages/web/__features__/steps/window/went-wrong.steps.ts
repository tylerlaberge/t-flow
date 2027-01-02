import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { EverySize } from './every-size';

// What went wrong, where there is little room for it: beside the box to write in, and over the decision.

When('the human presses "Queue" under the box', async (world: TFlowWorld) => {
  await (await world.app()).work.session.send('Queue').click();
});

/** Without scrolling for it: the line is wholly within whatever scrolls around it, and nothing lies over it. */
Then('at each size the first line of what went wrong can be read', async (world: TFlowWorld) => {
  const { page } = await world.app();
  const group = page.getByRole('group', { name: 'What went wrong', exact: true });
  const reason = group.getByRole('alert');
  await expect(reason).toBeVisible();
  const amiss = await world
    .its(EverySize)
    .amiss(async () => ((await reason.evaluate(showsItsFirstLine)) ? [] : ['it cannot']));
  expectThat(amiss).toEqual([]);
});

/** Runs in the page. */
function showsItsFirstLine(reason: Element): boolean {
  const words = reason.querySelector('p');
  if (!words) return false;
  const line = document.createRange();
  line.selectNodeContents(words);
  const [first] = line.getClientRects();
  if (!first) return false;
  for (let at: Element | null = reason; at; at = at.parentElement) {
    if (getComputedStyle(at).overflowY === 'visible') continue;
    const its = at.getBoundingClientRect();
    if (first.top < its.top - 1 || first.bottom > its.bottom + 1) return false;
  }
  const there = document.elementFromPoint(first.left + 2, (first.top + first.bottom) / 2);
  return there !== null && reason.contains(there);
}
