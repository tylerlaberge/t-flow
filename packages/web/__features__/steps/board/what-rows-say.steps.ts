import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { BoardRow, BoardSection } from '@t-flow/testing/ui/board-page';
import { type DataTable, Then, When } from 'quickpickle';

// What a row of the board says of its work, and the buttons at its end.

const boardOf = async (world: TFlowWorld) => (await world.app()).board;

const SECTIONS: readonly BoardSection[] = ['Needs you', 'In flight', 'On hold', 'Done today'];

function sectionCalled(name: string): BoardSection {
  const section = SECTIONS.find((one) => one === name);
  if (section === undefined) throw new Error(`The board has no section "${name}".`);
  return section;
}

/** The titles of all of its rows, and no other. */
Then(
  'the board shows under {string}, from the top:',
  async (world: TFlowWorld, section: string, table: DataTable) => {
    const titles = (await boardOf(world)).titlesIn(sectionCalled(section));
    await expect(titles).toHaveText(table.raw().flat());
  },
);

/** The words of a clock, where "{time}" stands for minutes and seconds, or for hours and minutes. */
function clock(words: string): RegExp {
  return new RegExp(words.replace('{time}', '(\\d\\d:\\d\\d|\\d+h \\d\\dm)'));
}

/** What each column of a table says of a row. */
const COLUMNS: Record<string, (row: BoardRow, words: string) => Locator> = {
  title: ({ row }) => row,
  mark: (row, words) => row.stateMark(words),
  'whose turn': (row, words) => row.turn(words),
  step: ({ row }, words) => row.getByText(words, { exact: true }),
  'what happens now': ({ row }, words) => row.getByText(words, { exact: true }),
  clock: ({ row }, words) => row.filter({ hasText: clock(words) }),
};

/** All the rows of the section, in their order, and of each all that the columns say. */
Then(
  '{string} has these rows, from the top:',
  async (world: TFlowWorld, name: string, table: DataTable) => {
    const board = await boardOf(world);
    const section = sectionCalled(name);
    const rows = table.hashes();
    await expect(board.titlesIn(section)).toHaveText(rows.map(({ title = '' }) => title));
    for (const { title = '', ...rest } of rows) {
      for (const [column, words] of Object.entries(rest)) {
        const part = COLUMNS[column];
        if (part === undefined) throw new Error(`A row of the board has no "${column}".`);
        await expect(part(board.rowIn(section, title), words)).toBeVisible();
      }
    }
  },
);

/** The colors of the design. */
const COLORS = new Map([
  ['the cyan of the agents', 'rgb(61, 224, 255)'],
  ['the amber of the human', 'rgb(255, 194, 61)'],
  ['the red of what went wrong', 'rgb(255, 93, 120)'],
]);

Then('the rows have an edge in these colors:', async (world: TFlowWorld, table: DataTable) => {
  const board = await boardOf(world);
  for (const { title = '', color = '' } of table.hashes()) {
    const drawnAs = COLORS.get(color);
    if (drawnAs === undefined) throw new Error(`The design has no color "${color}".`);
    await expect(board.row(title).row).toHaveCSS('border-left-color', drawnAs);
  }
});

Then(
  'the row {string} is marked {string}',
  async (world: TFlowWorld, title: string, cycle: string) => {
    await expect((await boardOf(world)).row(title).cycle).toHaveText(cycle);
  },
);

Then('the row {string} is marked with no cycle', async (world: TFlowWorld, title: string) => {
  const { row, cycle } = (await boardOf(world)).row(title);
  await expect(row).toBeVisible();
  await expect(cycle).toHaveCount(0);
});

Then('all of the row {string} is on one line', async (world: TFlowWorld, title: string) => {
  const row = (await boardOf(world)).row(title);
  await expect(row.row).toBeVisible();
  expect(await row.linesOfWords()).toBe(1);
});

// What can be pressed

/** Every button and link of each row but its title, whether or not they show before the pointer is there. */
Then('the rows have these buttons, and no other:', async (world: TFlowWorld, table: DataTable) => {
  const board = await boardOf(world);
  for (const { title = '', buttons = '' } of table.hashes()) {
    const row = board.row(title);
    const names = buttons.split(', ');
    for (const name of names) await expect(row.action(name).or(row.open(name))).toBeAttached();
    const all = row.row.getByRole('button').or(row.row.getByRole('link'));
    await expect(all).toHaveCount(names.length + 1);
  }
});

When(
  'the human presses the title of the row {string}',
  async (world: TFlowWorld, title: string) => {
    await (await boardOf(world)).row(title).title.click();
  },
);
