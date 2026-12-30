import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { z } from 'zod';
import { Database } from '../../../src/store/database.js';
import { MIGRATIONS } from '../../../src/store/migrations/index.js';

const Column = z.object({ name: z.string(), type: z.string() });
const Table = z.object({ name: z.string() });

type Row = Record<string, unknown>;

/** The columns that name a row of another table, each with what that row says in its own. */
const LINKED: Record<string, string> = {
  'trust.repository': 'repositories.id',
  'entries.work_id': 'work.id',
  'handoffs.work_id': 'work.id',
  'attachments.work_id': 'work.id',
  'messages.work_id': 'work.id',
};

/** A database by itself, and what is in every table of it but the list of the changes that it had. */
export class BoardWithTables {
  private opened: Database | null = null;
  private file = '';
  /** What was in each table before T-Flow opened it. */
  before: Record<string, Row[]> = {};

  constructor(private readonly world: TFlowWorld) {}

  /** Makes one with the changes up to this number, and a row in every table. */
  async make(lastChange: number): Promise<void> {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-tables-'));
    await this.world.closing.add(async () => {
      this.opened?.close();
      await rm(folder, { recursive: true, force: true });
    });
    this.file = join(folder, 't-flow.db');
    this.opened = new Database(this.file);
    this.opened.migrate(MIGRATIONS.filter(({ id }) => id <= lastChange));
    for (const table of this.tables) this.fill(table);
    this.before = this.now();
  }

  /** The next T-Flow opens it, and makes every change to it that it has not had yet. */
  open(): void {
    this.database.close();
    this.opened = new Database(this.file);
    this.opened.migrate(MIGRATIONS);
  }

  /** Every row of every table. */
  now(): Record<string, Row[]> {
    const rows = this.tables.map((table) => [table, this.database.all(`SELECT * FROM ${table}`)]);
    return Object.fromEntries(rows);
  }

  /** How each table and each index is made, by its name. */
  get made(): Row[] {
    return madeOf(this.database);
  }

  private get database(): Database {
    if (this.opened === null) throw new Error('No step before this one makes a board.');
    return this.opened;
  }

  /** In the order in which they were made. */
  private get tables(): string[] {
    const found = this.database.all(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name <> 'migrations' AND name NOT LIKE 'sqlite_%' ORDER BY rowid",
    );
    return found.map((row) => Table.parse(row).name);
  }

  /** Puts a row in it, with another value in every column. */
  private fill(table: string): void {
    const columns = this.database
      .all(`PRAGMA table_info(${table})`)
      .map((row) => Column.parse(row));
    const values = columns.map(({ name, type }, nth) => {
      const place = `${table}.${name}`;
      return type === 'TEXT' ? (LINKED[place] ?? place) : nth + 1;
    });
    const names = columns.map(({ name }) => name).join(', ');
    const marks = columns.map(() => '?').join(', ');
    this.database.run(`INSERT INTO ${table} (${names}) VALUES (${marks})`, ...values);
  }
}

/** How the tables and the indexes of a board are made that never had others. */
export function madeNew(): Row[] {
  const database = new Database(':memory:');
  database.migrate(MIGRATIONS);
  const made = madeOf(database);
  database.close();
  return made;
}

function madeOf(database: Database): Row[] {
  return database.all('SELECT type, name, sql FROM sqlite_master ORDER BY type, name');
}
