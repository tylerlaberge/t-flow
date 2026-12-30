import { closeSync, existsSync, openSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';
import type { Migration } from './migrations/migration.js';

/**
 * Makes an empty file, for the developer alone from the start, as those that SQLite puts beside it
 * will be. A file that is there is not even opened: the system forgets every lock that a process has
 * on a file as soon as the process closes it once, those of SQLite included.
 */
export function makeForOwnerAlone(file: string): void {
  if (existsSync(file)) return;
  try {
    closeSync(openSync(file, 'wx', 0o600));
  } catch (error) {
    // Somebody was a moment quicker.
    if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
  }
}

/**
 * T-Flow's SQLite database. Every write is on disk before the call that made it returns, so a
 * server that is killed loses nothing. Only repositories talk to it.
 */
export class Database {
  private readonly connection: DatabaseSync;
  private readonly statements = new Map<string, StatementSync>();
  private inTransaction = false;

  constructor(file: string) {
    if (file !== ':memory:') makeForOwnerAlone(file);
    this.connection = new DatabaseSync(file);
    this.connection.exec(
      'PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;',
    );
  }

  /** Applies, in order, each migration this database has not had yet. */
  migrate(migrations: readonly Migration[]): void {
    this.execute(
      'CREATE TABLE IF NOT EXISTS migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL)',
    );
    const applied = new Set(this.all('SELECT id FROM migrations').map((row) => row.id));
    for (const migration of [...migrations].sort((one, other) => one.id - other.id)) {
      if (applied.has(migration.id)) continue;
      this.transaction(() => {
        this.execute(migration.sql);
        this.run('INSERT INTO migrations (id, name) VALUES (?, ?)', migration.id, migration.name);
      });
    }
  }

  /** Runs statements as they are written, one after the other. */
  execute(sql: string): void {
    this.connection.exec(sql);
  }

  run(sql: string, ...values: SQLInputValue[]): void {
    this.statement(sql).run(...values);
  }

  /** Every row of a query, for the repository to read through its schema. */
  all(sql: string, ...values: SQLInputValue[]): Record<string, unknown>[] {
    return this.statement(sql).all(...values);
  }

  /** The first row of a query, or `undefined` when there is none. */
  first(sql: string, ...values: SQLInputValue[]): Record<string, unknown> | undefined {
    return this.statement(sql).get(...values);
  }

  /** Runs `work` so that all of its writes are saved, or none. A transaction inside another joins it. */
  transaction<Result>(work: () => Result): Result {
    if (this.inTransaction) return work();
    this.connection.exec('BEGIN IMMEDIATE');
    this.inTransaction = true;
    try {
      const result = work();
      this.connection.exec('COMMIT');
      return result;
    } catch (error) {
      // A full disk has SQLite end it by itself, and there is nothing left to take back.
      if (this.connection.isTransaction) this.connection.exec('ROLLBACK');
      throw error;
    } finally {
      this.inTransaction = false;
    }
  }

  close(): void {
    this.statements.clear();
    this.connection.close();
  }

  private statement(sql: string): StatementSync {
    const prepared = this.statements.get(sql) ?? this.connection.prepare(sql);
    this.statements.set(sql, prepared);
    return prepared;
  }
}
