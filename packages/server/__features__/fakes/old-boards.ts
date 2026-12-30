import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { SQLInputValue } from 'node:sqlite';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS_OF_ONE_REPOSITORY } from '../../src/store/migrations/index.js';
import type { Migration } from '../../src/store/migrations/migration.js';
import { twoStageFlow } from './flows.js';

type Row = Record<string, SQLInputValue>;

/** Any commit's name. */
export const SOME_COMMIT = '1234567890123456789012345678901234567890';

/** Makes the database of a board as an earlier version kept it, at a file. */
export function oldBoardAt(
  file: string,
  migrations: readonly Migration[] = MIGRATIONS_OF_ONE_REPOSITORY,
): Database {
  mkdirSync(dirname(file), { recursive: true });
  const board = new Database(file);
  board.migrate(migrations);
  return board;
}

/** Notes, as an earlier version did, that the human trusts the repository whose git folder this is. */
export function trustIn(board: Database, gitFolder: string): void {
  board.run(
    'INSERT INTO trust (git_folder, given_at) VALUES (?, ?)',
    gitFolder,
    '2026-12-28T12:00:00.000Z',
  );
}

/**
 * The board an earlier version kept in the git folder of a repository, for a test to write rows
 * into: such as that version wrote, and such as only a stranger would.
 */
export class OldBoardFolder {
  readonly folder: string;
  readonly board: Database;

  constructor(readonly gitFolder: string) {
    this.folder = join(gitFolder, 't-flow');
    this.board = oldBoardAt(join(this.folder, 't-flow.db'));
  }

  trusted(): this {
    trustIn(this.board, this.gitFolder);
    return this;
  }

  /** Work that waits at the first step of its flow, unless told otherwise. */
  work(id: string, unusual: Row = {}): this {
    const flow = twoStageFlow();
    return this.insert('work', {
      id,
      title: `Work ${id}`,
      description: 'As it was described.',
      source: JSON.stringify({ kind: 'described' }),
      flow: JSON.stringify(flow),
      state: 'paused',
      cycle: 1,
      position: 0,
      step_times: '[]',
      resumed: 0,
      branch: `tf/${id}`,
      base_commit: SOME_COMMIT,
      input_tokens: 0,
      output_tokens: 0,
      cost_usd: 0,
      added_at: '2026-12-01T12:00:00.000Z',
      ...unusual,
    });
  }

  /** A line of the transcript of a piece of work. */
  entry(work: string, id: string, seq: number, body: unknown, unusual: Row = {}): this {
    const written = typeof body === 'string' ? body : JSON.stringify(body);
    return this.insert('entries', {
      id,
      work_id: work,
      seq,
      at: '2026-12-01T12:01:00.000Z',
      cycle: 1,
      body: written,
      ...unusual,
    });
  }

  handoff(work: string, id: string, unusual: Row = {}): this {
    return this.insert('handoffs', {
      id,
      work_id: work,
      at: '2026-12-01T12:02:00.000Z',
      cycle: 1,
      stage: 'Plan',
      step: 'Write the plan',
      title: 'The plan',
      summary: 'Do it.',
      links: '[]',
      attachments: '[]',
      ...unusual,
    });
  }

  /** An attached file, with what is in it. `null`: the file itself was lost. */
  attachment(work: string, id: string, name: string, content: string | null): this {
    if (content !== null) {
      mkdirSync(join(this.folder, 'files', id), { recursive: true });
      writeFileSync(join(this.folder, 'files', id, name), content);
    }
    return this.insert('attachments', {
      id,
      work_id: work,
      name,
      media_type: 'text/plain',
      size: content?.length ?? 0,
      added_by: 'you',
      cycle: 1,
    });
  }

  message(work: string, id: string, unusual: Row = {}): this {
    return this.insert('messages', {
      id,
      work_id: work,
      text: 'Smaller, please.',
      attachments: '[]',
      state: 'queued',
      ...unusual,
    });
  }

  insert(table: string, row: Row): this {
    const names = Object.keys(row);
    const marks = names.map(() => '?').join(', ');
    const values = Object.values(row);
    this.board.run(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${marks})`, ...values);
    return this;
  }

  /** Lets go of the database, as a server that stopped does. */
  close(): this {
    this.board.close();
    return this;
  }
}
