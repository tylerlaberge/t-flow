import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';
import type { Migration } from './migrations/migration.js';

/**
 * T-Flow's SQLite database. Every write is on disk before the call that made it returns, so a
 * server that is killed loses nothing. Only repositories talk to it.
 */
export class Database {
  private readonly connection: DatabaseSync;
  private readonly statements = new Map<string, StatementSync>();
  private inTransaction = false;

  constructor(file: string) {
    this.connection = new DatabaseSync(file);
    this.connection.exec(
      'PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;',
    );
  }

  /** Applies, in order, each migration this database has not had yet. */
  migrate(migrations: readonly Migration[]): void {
    this.connection.exec(
      'CREATE TABLE IF NOT EXISTS migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL)',
    );
    const applied = new Set(this.all('SELECT id FROM migrations').map((row) => row.id));
    for (const migration of [...migrations].sort((one, other) => one.id - other.id)) {
      if (applied.has(migration.id)) continue;
      this.transaction(() => {
        this.connection.exec(migration.sql);
        this.run('INSERT INTO migrations (id, name) VALUES (?, ?)', migration.id, migration.name);
      });
    }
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
      this.connection.exec('ROLLBACK');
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
