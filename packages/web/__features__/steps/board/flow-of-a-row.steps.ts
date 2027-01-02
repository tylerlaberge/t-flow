import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { isAllThere, isReadAs, press, saysWhenPointedAt } from '../flows/flow-of-work';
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

// Beside what else is on the row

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
