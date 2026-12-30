import type { EntryOf } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// What stands in the session of the work: the transcript that the human reads.

/** The lines of the session where the work changed hands, or where T-Flow itself had something to say. */
async function marksOf(world: TFlowWorld): Promise<EntryOf<'marker'>[]> {
  const { api } = await world.tFlow();
  const { entries } = await api.session(world.work.id);
  return entries.filter((entry): entry is EntryOf<'marker'> => entry.kind === 'marker');
}

/** As many of the last marks as the table has rows, the newest at the end. An empty note is none. */
Then('the last marks in the session are:', async (world: TFlowWorld, table: DataTable) => {
  const [columns = []] = table.raw();
  const rows = table.hashes();
  const marks = (await marksOf(world)).slice(-rows.length).map(({ marker, note }) => {
    const told: Record<string, string> = { mark: marker, note: note ?? '' };
    return Object.fromEntries(columns.map((column) => [column, told[column]]));
  });
  expect(marks).toEqual(rows);
});
