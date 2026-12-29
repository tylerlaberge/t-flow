import type { Work } from '@t-flow/testing/api/types';
import type { DataTable } from 'quickpickle';

/** What a piece of work says in the columns that a table has. A cell is empty where it says nothing. */
export function workIn(table: DataTable, work: Work): Record<string, string> {
  const told = new Map([
    ['work', work.title],
    ['state', work.state],
    ['step', work.step ?? ''],
    ['place in the queue', work.queuePosition === null ? '' : `${work.queuePosition}`],
    ['what it says', work.live ?? ''],
  ]);
  const [columns = []] = table.raw();
  return Object.fromEntries(
    columns.map((column) => {
      const value = told.get(column);
      if (value === undefined) throw new Error(`Work says nothing of "${column}" here.`);
      return [column, value];
    }),
  );
}
