import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { Timeline } from '@t-flow/testing/ui/timeline';
import { type DataTable, Then, When } from 'quickpickle';

// The timeline of a piece of work in the browser: on its row of the board, or large on its page. What is
// drawn is asked for as a screen reader hears it.

const onTheRow = async (world: TFlowWorld, title: string) =>
  (await world.app()).board.row(title).timeline;

const onThePage = async (world: TFlowWorld) => (await world.app()).work.timeline;

/** The words of a scenario, where "{time}" stands for any time that passed: `12s`, `4m`, `1h 31m`. */
function saying(words: string): RegExp {
  const [first = '', ...rest] = words
    .split('{time}')
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`^${[first, ...rest].join('(\\d+s|\\d+m|\\d+h \\d\\dm)')}$`);
}

/** Every node, in the order of the flow. */
async function hasTheseSteps(nodes: Locator, table: DataTable): Promise<void> {
  const says = table.raw().flat();
  await expect(nodes).toHaveCount(says.length);
  for (const [at, words] of says.entries()) {
    await expect(nodes.nth(at)).toHaveAccessibleName(saying(words));
  }
}

async function says(timeline: Timeline, words: string): Promise<void> {
  await expect(timeline.all).toHaveAccessibleName(words);
}

Then(
  'the timeline of the row {string} says {string}',
  async (world: TFlowWorld, title: string, words: string) =>
    says(await onTheRow(world, title), words),
);

Then('the timeline on the page says {string}', async (world: TFlowWorld, words: string) =>
  says(await onThePage(world), words),
);

Then(
  'the timeline of the row {string} has these steps, and no other:',
  async (world: TFlowWorld, title: string, table: DataTable) =>
    hasTheseSteps((await onTheRow(world, title)).nodes, table),
);

Then(
  'the timeline of the row {string} has the step {string}',
  async (world: TFlowWorld, title: string, words: string) => {
    const [step = ''] = words.split('. ');
    await expect((await onTheRow(world, title)).node(step)).toHaveAccessibleName(saying(words));
  },
);

Then(
  'the timeline of the row {string} shows the whole name of the stage {string}',
  async (world: TFlowWorld, title: string, stage: string) => {
    const { stageNames } = await onTheRow(world, title);
    const name = stageNames.filter({ hasText: stage });
    await expect(name).toBeVisible();
    // A name that has no room is cut off by the browser, which its box still tells.
    expect(await name.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  },
);

Then(
  'the row {string} has the mark {string}',
  async (world: TFlowWorld, title: string, words: string) => {
    await expect((await onTheRow(world, title)).sentBack).toHaveAccessibleName(words);
  },
);

Then(
  'the row {string} has no mark of having been sent back',
  async (world: TFlowWorld, title: string) => {
    const timeline = await onTheRow(world, title);
    await expect(timeline.all).toBeVisible();
    await expect(timeline.sentBack).toHaveCount(0);
  },
);

// The large one, on the page of the work

Then(
  'the timeline on the page names these stages:',
  async (world: TFlowWorld, table: DataTable) => {
    await expect((await onThePage(world)).stageNames).toHaveText(table.raw().flat());
  },
);

/** Under its node, where there may be more, such as how long it took. */
Then('it names each step under its node:', async (world: TFlowWorld, table: DataTable) => {
  const { steps } = await onThePage(world);
  await expect(steps).toHaveCount(table.raw().length);
  await expect(steps).toContainText(table.raw().flat());
});

When(
  'the human presses the step {string} of the timeline',
  async (world: TFlowWorld, step: string) => {
    await (await onThePage(world)).stepLink(step).click();
  },
);

Then('the session shows where {string} began', async (world: TFlowWorld, step: string) => {
  await expect((await world.app()).work.session.marker(step)).toBeInViewport();
});

Then('the session does not show where {string} began', async (world: TFlowWorld, step: string) => {
  const marker = (await world.app()).work.session.marker(step);
  await expect(marker).toBeAttached();
  await expect(marker).not.toBeInViewport();
});
