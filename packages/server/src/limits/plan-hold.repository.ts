import { z } from 'zod';
import type { Database } from '../store/database.js';
import { PlanHold } from './plan-hold.js';

const HoldRow = z
  .object({
    which: z.enum(['5-hour', 'weekly']).nullable(),
    resets_at: z.string().nullable(),
    until: z.string(),
  })
  .transform((row) => new PlanHold(row.which, row.resets_at, row.until));

/** The one hold that may stand, kept so that a server started meanwhile holds too. */
export class PlanHoldRepository {
  constructor(private readonly database: Database) {}

  find(): PlanHold | null {
    const row = this.database.first('SELECT which, resets_at, until FROM plan_hold');
    return row === undefined ? null : HoldRow.parse(row);
  }

  /** Keeps this hold in place of the one before. `null`: none stands any more. */
  keep(hold: PlanHold | null): void {
    this.database.run('DELETE FROM plan_hold');
    if (hold === null) return;
    this.database.run(
      'INSERT INTO plan_hold (which, resets_at, until) VALUES (?, ?, ?)',
      hold.which,
      hold.resetsAt,
      hold.until,
    );
  }
}
