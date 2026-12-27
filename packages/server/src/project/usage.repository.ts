import type { Usage } from '@t-flow/contract';
import { z } from 'zod';
import type { Database } from '../store/database.js';

const UsageRow = z
  .object({ input_tokens: z.number(), output_tokens: z.number(), cost_usd: z.number() })
  .transform(
    (row): Usage => ({
      inputTokens: row.input_tokens,
      outputTokens: row.output_tokens,
      costUsd: row.cost_usd,
    }),
  );

/** What the agents spent and when, kept apart from the work so that removed work still counts. */
export class UsageRepository {
  constructor(private readonly database: Database) {}

  /** Records what one piece of work's agent spent since it last reported. */
  add(work: string, at: string, spent: Usage): void {
    this.database.run(
      'INSERT INTO usage (work_id, at, input_tokens, output_tokens, cost_usd) VALUES (?, ?, ?, ?, ?)',
      work,
      at,
      spent.inputTokens,
      spent.outputTokens,
      spent.costUsd,
    );
  }

  /** Everything spent from this moment on. */
  since(moment: string): Usage {
    const row = this.database.first(
      `SELECT COALESCE(SUM(input_tokens), 0) AS input_tokens,
              COALESCE(SUM(output_tokens), 0) AS output_tokens,
              COALESCE(SUM(cost_usd), 0) AS cost_usd
         FROM usage WHERE at >= ?`,
      moment,
    );
    return UsageRow.parse(row);
  }
}
