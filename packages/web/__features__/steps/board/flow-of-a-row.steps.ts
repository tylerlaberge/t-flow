import { expect, type Page } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import {
  isAllThere,
  isReadAs,
  press,
  pressForAnotherTab,
  saysWhenPointedAt,
} from '../flows/flow-of-work';
import { colorCalled } from './colors';

// The flow that a row of the board names, which its work follows or followed.

const boardOf = async (world: TFlowWorld) => (await world.app()).board;

/** There may be other rows. Of these, the name can be seen, and is all that the flow says in words. */
Then(
  'these rows are on the board, each with the name of its flow:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    for (const { section = '', title = '', flow: name = '' } of table.hashes()) {
      const { flow } = board.rowIn(section, title);
      await expect(flow).toBeVisible();
      await expect(flow).toHaveText(name);
    }
  },
);

Then(
  'the flow on each of these rows, when pointed at, says:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    for (const { title = '', says = '' } of table.hashes())
      await saysWhenPointedAt(board.row(title).flow, says);
  },
);

Then(
  'a screen reader reads the flow on each of these rows as:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    for (const { title = '', icon = '', name = '' } of table.hashes())
      await isReadAs(board.row(title).flow, icon, name);
  },
);

/** The colors of its words, of what these stand on, and of its icon. */
Then(
  'the flow has the same colors on each of these rows, and none of them is the cyan, the amber or the red of a turn:',
  async (world: TFlowWorld, table: DataTable) => {
    const board = await boardOf(world);
    const looks: string[][] = [];
    for (const [title = ''] of table.raw()) {
      const { flow } = board.row(title);
      await expect(flow).toBeVisible();
      const { color, backgroundColor } = await flow.evaluate((mark) => {
        const style = getComputedStyle(mark);
        return { color: style.color, backgroundColor: style.backgroundColor };
      });
      const icon = await flow.getByRole('img').evaluate((mark) => getComputedStyle(mark).color);
      looks.push([color, backgroundColor, icon]);
    }
    const [first = []] = looks;
    expect(looks).toEqual(looks.map(() => first));
    const ofTurns = ['the cyan of the agents', 'the amber of the human'];
    for (const name of [...ofTurns, 'the red of what went wrong'])
      expect(first).not.toContain(colorCalled(name));
  },
);

Then(
  "no part of the flow's name is cut off on the row {string}",
  async (world: TFlowWorld, title: string) => {
    await isAllThere((await boardOf(world)).row(title).flow);
  },
);

When('the human presses the flow on the row {string}', async (world: TFlowWorld, title: string) => {
  await press((await boardOf(world)).row(title).flow);
});

/** The tab that a press on a flow opened. */
class OtherTab {
  page: Page | null = null;
}

When(
  'the human presses the flow on the row {string}, with ⌘ or Ctrl held',
  async (world: TFlowWorld, title: string) => {
    world.its(OtherTab).page = await pressForAnotherTab((await boardOf(world)).row(title).flow);
  },
);

/** "The work" is the one that was spoken of last. */
Then(
  'the page of the work is open in another tab, and the board is still open in this one',
  async (world: TFlowWorld) => {
    const other = world.its(OtherTab).page;
    if (other === null) throw new Error('No step before this one opens another tab.');
    const { title } = await world.workNow();
    await expect(other.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect((await boardOf(world)).row(title).row).toBeVisible();
  },
);

// Beside what else is on the row

/** Every mark is there, and each begins where the one before it ends, or after that. */
Then(
  'no two of the {int} marks on the timeline of each of these rows lie over one another:',
  async (world: TFlowWorld, count: number, table: DataTable) => {
    const board = await boardOf(world);
    for (const title of table.raw().flat()) {
      const { nodes } = board.row(title).timeline;
      await expect(nodes).toHaveCount(count);
      const sides = await nodes.evaluateAll((marks) =>
        marks.map((mark) => {
          const { left, right } = mark.getBoundingClientRect();
          return { left, right };
        }),
      );
      const lapped = sides.filter(({ left }, at) => left < (sides[at - 1]?.right ?? 0) - 0.5);
      expect(lapped).toEqual([]);
    }
  },
);

Then(
  'the timeline of the row {string} is under its title, its flow and its repository',
  async (world: TFlowWorld, title: string) => {
    const row = (await boardOf(world)).row(title);
    const timeline = await row.timeline.all.boundingBox();
    expect(timeline).not.toBeNull();
    for (const part of [row.title, row.flow, row.repository]) {
      await expect(part).toBeVisible();
      const box = await part.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(timeline?.y ?? 0);
    }
  },
);
