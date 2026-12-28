import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { Database } from '../../src/store/database.js';

const test = base.extend<{ database: Database }>({
  database: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-store-'));
    const database = new Database(join(folder, 't-flow.db'));
    database.execute('CREATE TABLE kept (what TEXT)');
    await use(database);
    database.close();
    await rm(folder, { recursive: true, force: true });
  },
});

describe('a change that cannot be saved', () => {
  test('says why, when the disk is full, and leaves everything as it was', ({ database }) => {
    database.run("INSERT INTO kept (what) VALUES ('before')");
    // As a disk is that has no room left: the database can get no larger.
    database.execute('PRAGMA max_page_count = 3');

    expect(() =>
      database.transaction(() => {
        for (let nth = 0; nth < 100; nth += 1) {
          database.run('INSERT INTO kept (what) VALUES (?)', 'x'.repeat(4_000));
        }
      }),
    ).toThrow('full');

    expect(database.all('SELECT what FROM kept')).toEqual([{ what: 'before' }]);
    database.execute('PRAGMA max_page_count = 1000');
    database.transaction(() => database.run("INSERT INTO kept (what) VALUES ('after')"));
    expect(database.all('SELECT what FROM kept')).toHaveLength(2);
  });
});
