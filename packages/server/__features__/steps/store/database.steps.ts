import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { UsageRepository } from '../../../src/project/usage.repository.js';
import { Database } from '../../../src/store/database.js';
import { MIGRATIONS } from '../../../src/store/migrations/index.js';

// The database itself: a file of the scenario's own.

/** Notes that the scenario keeps in it, and the disk that it is on. */
class Notes {
  private opened: Database | null = null;
  failure: Error | null = null;

  constructor(private readonly world: TFlowWorld) {}

  async make(): Promise<void> {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-store-'));
    await this.world.closing.add(() => rm(folder, { recursive: true, force: true }));
    const database = new Database(join(folder, 't-flow.db'));
    await this.world.closing.add(() => database.close());
    database.execute('CREATE TABLE notes (what TEXT)');
    this.opened = database;
  }

  get database(): Database {
    if (this.opened === null) throw new Error('No step before this one makes the database.');
    return this.opened;
  }

  /** Keeps all of them in one change. */
  keep(notes: readonly string[]): void {
    const { database } = this;
    database.transaction(() => {
      for (const note of notes) database.run('INSERT INTO notes (what) VALUES (?)', note);
    });
  }

  get all(): unknown[] {
    return this.database.all('SELECT what FROM notes').map(({ what }) => what);
  }
}

Given('a database that keeps the note {string}', async (world: TFlowWorld, note: string) => {
  await world.its(Notes).make();
  world.its(Notes).keep([note]);
  expect(world.its(Notes).all).toEqual([note]);
});

/** As on such a disk, the file can get no larger: of a few pages, none is free. */
Given('its disk has no room left', (world: TFlowWorld) => {
  world.its(Notes).database.execute('PRAGMA max_page_count = 3');
});

When(
  'T-Flow keeps {int} long notes there, all in one change',
  (world: TFlowWorld, count: number) => {
    const notes = Array.from({ length: count }, () => 'x'.repeat(4_000));
    try {
      world.its(Notes).keep(notes);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      world.its(Notes).failure = error;
    }
  },
);

Then('that fails with {string}', (world: TFlowWorld, message: string) => {
  expect(world.its(Notes).failure?.message).toBe(message);
});

When(
  'its disk has room again, and T-Flow keeps the note {string}',
  (world: TFlowWorld, note: string) => {
    world.its(Notes).database.execute('PRAGMA max_page_count = 1000');
    world.its(Notes).keep([note]);
  },
);

Then('the database has these notes, and no other:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(Notes).all).toEqual(table.raw().flat());
});

// What was spent on a day

/** What SQLite says of the queries that the board makes for it, on a database that T-Flow has made. */
class SpentSince {
  private readonly database = new Database(':memory:');
  readonly plans: string[] = [];

  constructor() {
    this.database.migrate(MIGRATIONS);
  }

  /** Has the board add it up, and asks of each query that this takes how SQLite goes about it. */
  addUp(): void {
    const { database } = this;
    const explained = new Proxy(database, {
      get: (_, name) => {
        if (name !== 'first') throw new Error(`The board asks the database by "${String(name)}".`);
        return (sql: string, ...values: string[]) => {
          const plan = database.all(`EXPLAIN QUERY PLAN ${sql}`, ...values);
          this.plans.push(...plan.map(({ detail }) => String(detail)));
          return database.first(sql, ...values);
        };
      },
    });
    new UsageRepository(explained).since('2026-12-28T00:00:00.000Z');
  }
}

When('the board adds up what was spent since a moment', (world: TFlowWorld) =>
  world.its(SpentSince).addUp(),
);

/** `SEARCH` goes straight to where they begin. `SCAN` would read every row there is. */
Then(
  'SQLite goes by an index to what was spent since then, and reads nothing of before',
  (world: TFlowWorld) => {
    const { plans } = world.its(SpentSince);
    expect(plans).toHaveLength(1);
    expect(plans[0]).toMatch(/^SEARCH usage USING INDEX \S+ \(at>\?\)$/);
  },
);
