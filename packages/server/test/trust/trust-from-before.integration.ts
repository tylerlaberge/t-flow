import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test as base, describe, expect } from 'vitest';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import type { Migration } from '../../src/store/migrations/migration.js';
import { TrustRepository } from '../../src/trust/trust.repository.js';
import { TrustFromBefore } from '../../src/trust/trust-from-before.js';

const HERE = '/repo/.git';

/** The migrations of the last version that read flows and settings in the checkout. */
const FROM_BEFORE = MIGRATIONS.filter(({ id }) => id <= 7);

const test = base.extend<{ file: string }>({
  file: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-trust-'));
    await use(join(folder, 't-flow.db'));
    await rm(folder, { recursive: true, force: true });
  },
});

/** Keeps a board as a version with these migrations did, which was told to trust this place. */
function keepBoard(file: string, migrations: readonly Migration[], trusted: string | null): void {
  const board = new Database(file);
  board.migrate(migrations);
  if (trusted) new TrustRepository(board).keep(trusted, '2026-12-28T12:00:00.000Z');
  board.close();
}

describe('the trust an earlier version was given', () => {
  test('covers the repository it was given to, at its place, and the board stays as it was', async ({
    file,
  }) => {
    keepBoard(file, FROM_BEFORE, HERE);
    const before = await readFile(file);

    expect(new TrustFromBefore(file).covers(HERE)).toBe(true);

    expect(await readFile(file)).toEqual(before);
  });

  test('covers no copy of it at another place', ({ file }) => {
    keepBoard(file, FROM_BEFORE, HERE);

    expect(new TrustFromBefore(file).covers('/copy/.git')).toBe(false);
  });

  test('is read after a crash as well, when it is only in the log of the database', async ({
    file,
  }) => {
    const crashed = `${file}.crashed`;
    keepBoard(crashed, FROM_BEFORE, null);
    const board = new DatabaseSync(crashed);
    board.exec('PRAGMA wal_autocheckpoint = 0');
    board.prepare('INSERT INTO trust (git_folder, given_at) VALUES (?, ?)').run(HERE, 'then');
    for (const part of ['', '-wal']) await copyFile(`${crashed}${part}`, `${file}${part}`);
    board.close();

    expect(new TrustFromBefore(file).covers(HERE)).toBe(true);
  });
});

describe('what is no such trust', () => {
  test('is that given to this version: its question is not about the files of the checkout', ({
    file,
  }) => {
    keepBoard(file, MIGRATIONS, HERE);

    expect(new TrustFromBefore(file).covers(HERE)).toBe(false);
  });

  test('is a board that this version has taken over since, though an earlier one was trusted', ({
    file,
  }) => {
    keepBoard(file, FROM_BEFORE, HERE);
    keepBoard(file, MIGRATIONS, null);

    expect(new TrustFromBefore(file).covers(HERE)).toBe(false);
  });

  test('is a board of a version that did not ask, one just begun, and none at all', ({ file }) => {
    expect(new TrustFromBefore(file).covers(HERE)).toBe(false);
    new DatabaseSync(file).close();
    expect(new TrustFromBefore(file).covers(HERE)).toBe(false);

    keepBoard(
      file,
      FROM_BEFORE.filter(({ id }) => id < 7),
      null,
    );

    expect(new TrustFromBefore(file).covers(HERE)).toBe(false);
  });
});
