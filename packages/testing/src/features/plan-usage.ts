import type { DataTable } from 'quickpickle';
import type { LimitUsage, PlanUsage } from '../api/types.js';

const SECOND = 1_000;
const PER_UNIT = { d: 24 * 60 * 60, h: 60 * 60, m: 60 } as const;

/** `3h 00m` or `1d 15h` from now, and half a minute more, so that it still reads so when it is looked at. */
function momentIn(written: string): string {
  const parts = [...written.matchAll(/(\d+)([dhm])/g)];
  if (parts.length === 0) throw new Error(`"${written}" is no time that is left: write "3h 00m".`);
  const seconds = parts.reduce(
    (sum, [, count, unit]) =>
      sum + Number(count) * (unit === 'd' ? PER_UNIT.d : unit === 'h' ? PER_UNIT.h : PER_UNIT.m),
    30,
  );
  return new Date(Date.now() + seconds * SECOND).toISOString();
}

/** When a limit resets, as its row has it: at a time, in so long, or not at all while nothing is used. */
function resetOf(row: Record<string, string>): string | null {
  const { 'resets at': at = '', 'resets in': left = '' } = row;
  if (at !== '') return at;
  return left === '' ? null : momentIn(left);
}

/** How much of a Claude plan is used, as a table has it: a row for each limit that is known. */
export function planUsageIn(table: DataTable): PlanUsage {
  const usage: PlanUsage = { fiveHour: null, week: null };
  for (const row of table.hashes()) {
    const { limit = '', used = '' } = row;
    if (!/^\d+%$/.test(used))
      throw new Error(`"${used}" does not say how much is used: write "28%".`);
    const known: LimitUsage = { percent: Number.parseInt(used, 10), resetsAt: resetOf(row) };
    if (limit === '5-hour') usage.fiveHour = known;
    else if (limit === 'weekly') usage.week = known;
    else throw new Error(`A plan has no "${limit}" limit.`);
  }
  return usage;
}
