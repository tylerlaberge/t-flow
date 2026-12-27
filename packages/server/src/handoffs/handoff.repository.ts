import type { Decision, Link } from '@t-flow/contract';
import { z } from 'zod';
import type { Database } from '../store/database.js';
import { jsonColumn } from '../store/json-column.js';

/** What an agent handed over, as it is kept: its files by their attachment ids. */
export interface StoredHandoff {
  id: string;
  work: string;
  at: string;
  cycle: number;
  stage: string;
  step: string;
  title: string;
  brief: string | null;
  summary: string;
  links: Link[];
  attachments: string[];
  decision: Decision | null;
}

const DecisionSchema: z.ZodType<Decision> = z.object({
  kind: z.enum(['approved', 'changes-requested']),
  note: z.string().nullable(),
});

const HandoffRow = z
  .object({
    id: z.string(),
    work_id: z.string(),
    at: z.string(),
    cycle: z.number(),
    stage: z.string(),
    step: z.string(),
    title: z.string(),
    brief: z.string().nullable(),
    summary: z.string(),
    links: jsonColumn(z.array(z.object({ label: z.string(), url: z.string() }))),
    attachments: jsonColumn(z.array(z.string())),
    decision: jsonColumn(DecisionSchema).nullable(),
  })
  .transform(({ work_id, ...handoff }): StoredHandoff => ({ ...handoff, work: work_id }));

const COLUMNS =
  'id, work_id, at, cycle, stage, step, title, brief, summary, links, attachments, decision';

/** Every handoff of every cycle of every piece of work. */
export class HandoffRepository {
  constructor(private readonly database: Database) {}

  insert(handoff: StoredHandoff): void {
    this.database.run(
      `INSERT INTO handoffs (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      handoff.id,
      handoff.work,
      handoff.at,
      handoff.cycle,
      handoff.stage,
      handoff.step,
      handoff.title,
      handoff.brief,
      handoff.summary,
      JSON.stringify(handoff.links),
      JSON.stringify(handoff.attachments),
      handoff.decision === null ? null : JSON.stringify(handoff.decision),
    );
  }

  /** Records what the human decided at the gate a handoff opened. */
  decide(id: string, decision: Decision): void {
    this.database.run(
      'UPDATE handoffs SET decision = ? WHERE id = ?',
      JSON.stringify(decision),
      id,
    );
  }

  find(id: string): StoredHandoff | undefined {
    const row = this.database.first(`SELECT ${COLUMNS} FROM handoffs WHERE id = ?`, id);
    return row && HandoffRow.parse(row);
  }

  /** The handoffs of a piece of work, newest first. */
  ofWork(work: string): StoredHandoff[] {
    return this.database
      .all(`SELECT ${COLUMNS} FROM handoffs WHERE work_id = ? ORDER BY seq DESC`, work)
      .map((row) => HandoffRow.parse(row));
  }
}
