import type { Entry, EntryOf } from '@t-flow/contract';
import { z } from 'zod';
import type { Database } from '../store/database.js';
import { jsonColumn } from '../store/json-column.js';
import { EntryBodySchema, type UnnumberedEntry } from './entry.schema.js';

/** What a line is filed under besides its work: the tool call it shows, the handoff it is about. */
export interface EntryTags {
  /** The runtime's id of the tool call a `tool` line shows. */
  call?: string;
  /** The handoff a `handoff` line made, or a decision's marker judged. */
  handoff?: string | null;
}

/** A line that tells of a handoff or a decision, with the handoff it is about. */
export interface ChronicledEntry {
  entry: Entry;
  handoff: string | null;
}

const EntryRow = z
  .object({
    id: z.string(),
    seq: z.number(),
    at: z.string(),
    cycle: z.number(),
    stage: z.string().nullable(),
    step: z.string().nullable(),
    body: jsonColumn(EntryBodySchema),
    handoff_id: z.string().nullable(),
  })
  .transform(
    ({ body, handoff_id, ...stamp }): ChronicledEntry => ({
      entry: { ...stamp, ...body },
      handoff: handoff_id,
    }),
  );

const COLUMNS = 'id, seq, at, cycle, stage, step, body, handoff_id';
const IS_A = "json_extract(body, '$.kind')";

/** The transcript of every piece of work: its lines in the order they were written. */
export class EntryRepository {
  constructor(private readonly database: Database) {}

  /** Writes a line at the end of a work's transcript, and gives it its number there. */
  append(work: string, entry: UnnumberedEntry, tags: EntryTags = {}): Entry {
    const { id, at, cycle, stage, step, ...body } = entry;
    const last = this.database.first(
      'SELECT COALESCE(MAX(seq), 0) AS seq FROM entries WHERE work_id = ?',
      work,
    );
    const seq = z.object({ seq: z.number() }).parse(last).seq + 1;
    this.database.run(
      'INSERT INTO entries (id, work_id, seq, at, cycle, stage, step, body, call, handoff_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id,
      work,
      seq,
      at,
      cycle,
      stage,
      step,
      JSON.stringify(body),
      tags.call ?? null,
      tags.handoff ?? null,
    );
    return { ...entry, seq };
  }

  /** Rewrites what a line says: a tool call that ended, a question that was answered. */
  rewrite(entry: Entry): void {
    const { id, seq: _seq, at: _at, cycle: _cycle, stage: _stage, step: _step, ...body } = entry;
    this.database.run('UPDATE entries SET body = ? WHERE id = ?', JSON.stringify(body), id);
  }

  /** The lines of a work's transcript after the one numbered `after`, oldest first. */
  ofWork(work: string, after = 0): Entry[] {
    return this.read(`work_id = ? AND seq > ? ORDER BY seq`, work, after);
  }

  find(work: string, id: string): Entry | undefined {
    return this.read('work_id = ? AND id = ?', work, id)[0];
  }

  /** The line of the tool call a runtime knows by this id. */
  ofCall(work: string, call: string): EntryOf<'tool'> | undefined {
    return this.read('work_id = ? AND call = ?', work, call).filter(isTool)[0];
  }

  /** The tool calls of a work that have not ended, oldest first. */
  runningTools(work: string): EntryOf<'tool'>[] {
    return this.read(
      `work_id = ? AND ${IS_A} = 'tool' AND json_extract(body, '$.state') = 'running' ORDER BY seq`,
      work,
    ).filter(isTool);
  }

  /** The lines that tell a work's history: where it changed hands and what was handed over. */
  chronicle(work: string): ChronicledEntry[] {
    return this.rows(`work_id = ? AND ${IS_A} IN ('marker', 'handoff') ORDER BY seq`, work);
  }

  private read(where: string, ...values: (string | number)[]): Entry[] {
    return this.rows(where, ...values).map(({ entry }) => entry);
  }

  private rows(where: string, ...values: (string | number)[]): ChronicledEntry[] {
    return this.database
      .all(`SELECT ${COLUMNS} FROM entries WHERE ${where}`, ...values)
      .map((row) => EntryRow.parse(row));
  }
}

function isTool(entry: Entry): entry is EntryOf<'tool'> {
  return entry.kind === 'tool';
}
