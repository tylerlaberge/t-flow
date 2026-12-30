import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TFlowApp } from '@t-flow/testing/ui/t-flow-app';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { decisionButton } from '../gates/decision-buttons';
import { EverySize } from './every-size';
import { isCovered } from './in-view';
import { outOfReach, scrollsSideways } from './reach';
import { wordsBeyond, wordsOverWords } from './words';

// What holds at every size of the window that a scenario names. The window is given these sizes one after the
// other, while the app stays open, and what is amiss at any of them is told with its size.

Given(
  'a window of each of these widths, both {int} and {int} high:',
  (world: TFlowWorld, one: number, other: number, widths: DataTable) => {
    world.its(EverySize).are(widths.raw().flat().map(Number), [one, other]);
  },
);

// What can be reached

/** Every dialog on the page. One that another was opened from is still there, under it. */
const dialogs = ({ page }: TFlowApp) => page.getByRole('dialog').or(page.getByRole('alertdialog'));

/** What a scenario looks for controls in. While something is open over the page, that is all there is. */
const PARTS: Readonly<Record<string, (app: TFlowApp) => Locator>> = {
  page: ({ page }) => page.locator('body'),
  'open dialog': (app) => dialogs(app).last(),
  'open menu': ({ page }) => page.getByRole('menu'),
  'list of what waits': ({ waitingList }) => waitingList,
};

for (const [name, partOf] of Object.entries(PARTS)) {
  Then(`at each size every control of the ${name} can be reached`, async (world: TFlowWorld) => {
    const app = await world.app();
    if (name === 'page') await expect(dialogs(app)).toHaveCount(0);
    await expect(partOf(app)).toBeVisible();
    const lost = await world.its(EverySize).amiss((at) => partOf(at).evaluate(outOfReach));
    expectThat(lost).toEqual([]);
  });
}

/** Neither the page, its main part, the session, the open tab nor a dialog. */
Then(
  'at each size neither the page nor what is open on it scrolls sideways',
  async (world: TFlowWorld) => {
    const amiss = await world.its(EverySize).amiss(({ page }) => page.evaluate(scrollsSideways));
    expectThat(amiss).toEqual([]);
  },
);

Then('at each size no words lie over other words', async (world: TFlowWorld) => {
  const amiss = await world.its(EverySize).amiss(({ page }) => page.evaluate(wordsOverWords));
  expectThat(amiss).toEqual([]);
});

Then(
  'at each size no words of the list of what waits go beyond its sides',
  async (world: TFlowWorld) => {
    await expect((await world.app()).waitingList).toBeVisible();
    const amiss = await world
      .its(EverySize)
      .amiss(({ waitingList }) => waitingList.evaluate(wordsBeyond));
    expectThat(amiss).toEqual([]);
  },
);

// The decision under the handoff, and the summary over it

/** All of it is in the window, with nothing over it, and nobody scrolled for it. */
async function isWhollyInView(part: Locator): Promise<boolean> {
  if (!(await part.isVisible()) || (await part.evaluate(isCovered))) return false;
  return part.evaluate((one) => {
    const { left, top, right, bottom } = one.getBoundingClientRect();
    return left >= 0 && top >= 0 && right <= innerWidth + 0.5 && bottom <= innerHeight + 0.5;
  });
}

Then(
  'at each size the buttons {string} and {string} under the handoff are wholly in view',
  async (world: TFlowWorld, ...names: string[]) => {
    for (const name of names) await expect(decisionButton(await world.app(), name)).toBeVisible();
    const amiss = await world.its(EverySize).amiss(async (app) => {
      const seen = names.map((name) => isWhollyInView(decisionButton(app, name)));
      const isSeen = await Promise.all(seen);
      return names.filter((_, at) => !isSeen[at]).map((name) => `"${name}"`);
    });
    expectThat(amiss).toEqual([]);
  },
);

Then(
  'at each size the button {string} under the handoff is wholly in view',
  async (world: TFlowWorld, name: string) => {
    await expect(decisionButton(await world.app(), name)).toBeVisible();
    const amiss = await world
      .its(EverySize)
      .amiss(async (app) =>
        (await isWhollyInView(decisionButton(app, name))) ? [] : [`"${name}"`],
      );
    expectThat(amiss).toEqual([]);
  },
);

Then(
  'at each size what the human is told of the decision is wholly in view',
  async (world: TFlowWorld) => {
    const { outcome } = (await world.app()).work.handoff;
    await expect(outcome).toBeVisible();
    const amiss = await world
      .its(EverySize)
      .amiss(async () => ((await isWhollyInView(outcome)) ? [] : ['it is not']));
    expectThat(amiss).toEqual([]);
  },
);

/** Further than any handoff in these features is long. */
const TO_THE_END = 20_000;

/** Turns the wheel as a person does who reads: with the pointer right over the decision. */
async function turnTheWheel({ page, work }: TFlowApp, by: number): Promise<void> {
  const decision = work.panel.getByRole('group', { name: 'Your decision' });
  const box = await decision.boundingBox();
  if (box === null) throw new Error('No decision is on the page.');
  await page.mouse.move(box.x + box.width / 2, box.y - 6);
  await page.mouse.wheel(0, by);
}

/**
 * The wheel is turned with the pointer over the handoff. Then the last line is wholly in view, with nothing
 * over it, and over it stand as many lines of the summary as there is room for.
 */
Then(
  'at each size the mouse wheel brings {string} into view, the last line of the summary, with {int} lines or more to read at once',
  async (world: TFlowWorld, last: string, least: number) => {
    const { summary } = (await world.app()).work.handoff;
    await expect(summary.getByText(last)).toBeAttached();
    const amiss = await world.its(EverySize).amiss(async (app) => {
      if (!(await app.work.panel.isVisible())) return ['the handoff is not to be seen'];
      await turnTheWheel(app, -TO_THE_END);
      await turnTheWheel(app, TO_THE_END);
      const line = summary.getByText(last);
      const comes = expect.poll(() => isWhollyInView(line), { timeout: 1_000 }).toBe(true);
      if (!(await comes.then(() => true).catch(() => false))) return ['it does not come into view'];
      const lines = await line.evaluate(linesInView);
      return lines >= least ? [] : [`only ${lines} lines are in view`];
    });
    expectThat(amiss).toEqual([]);
  },
);

/** How many lines like this one there is room for in what it scrolls in, down to its own foot. Runs in the page. */
function linesInView(line: Element): number {
  let top = 0;
  for (let at = line.parentElement; at; at = at.parentElement)
    if (getComputedStyle(at).overflowY !== 'visible')
      top = Math.max(top, at.getBoundingClientRect().top);
  const height = Number.parseFloat(getComputedStyle(line).lineHeight);
  return Math.floor((line.getBoundingClientRect().bottom - top) / height);
}
