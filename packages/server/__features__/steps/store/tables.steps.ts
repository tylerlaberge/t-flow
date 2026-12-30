import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { BoardWithTables, madeNew } from './board-with-tables.js';

// The tables of a board, and what is in them before and after they change.

const board = (world: TFlowWorld) => world.its(BoardWithTables);

/** The columns that the rows of a board have, each by its table: `work.title`. */
function columnsOf(tables: Record<string, Record<string, unknown>[]>): string[] {
  return Object.entries(tables).flatMap(([table, [row = {}]]) =>
    Object.keys(row).map((column) => `${table}.${column}`),
  );
}

Given(
  'a board with the first {int} changes to its tables, and a row in each that says something in every column',
  async (world: TFlowWorld, changes: number) => {
    await board(world).make(changes);
    const tables = Object.entries(board(world).before);
    expect(tables.length).toBeGreaterThan(0);
    for (const [table, rows] of tables) {
      expect([table, rows.length]).toEqual([table, 1]);
      expect(Object.values(rows[0] ?? {})).not.toContain(null);
    }
  },
);

When('T-Flow opens that board', (world: TFlowWorld) => board(world).open());

Then('these columns are gone from it, and no other:', (world: TFlowWorld, table: DataTable) => {
  const now = columnsOf(board(world).now());
  const gone = columnsOf(board(world).before).filter((column) => !now.includes(column));
  expect(gone.sort()).toEqual(table.raw().flat().sort());
});

/** Every row of every table, by the columns that are still there. */
Then('everything else in its rows is as it was', (world: TFlowWorld) => {
  const now = board(world).now();
  const still = columnsOf(now);
  const left = Object.entries(board(world).before).map(([table, rows]) => [
    table,
    rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).filter(([column]) => still.includes(`${table}.${column}`)),
      ),
    ),
  ]);
  expect(now).toEqual(Object.fromEntries(left));
});

/** To the letter, with their indexes. */
Then('its tables are those of a new board', (world: TFlowWorld) => {
  expect(board(world).made).toEqual(madeNew());
});
