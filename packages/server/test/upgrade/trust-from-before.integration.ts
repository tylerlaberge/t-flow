import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test as base, describe, expect } from 'vitest';
import { RegisterRepository } from '../../src/repositories/register.repository.js';
import { StateFolder } from '../../src/server/state-folder.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import type { Migration } from '../../src/store/migrations/migration.js';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { TrustRepository } from '../../src/trust/trust.repository.js';
import { TrustFromBefore } from '../../src/upgrade/trust-from-before.js';

const HERE = '/repo/.git';

/** The migrations of the last version that read flows and settings in the checkout. */
const FROM_BEFORE = MIGRATIONS.filter(({ id }) => id <= 7);

const test = base.extend<{ file: string }>({
  file: async ({}, use) => {
    const gitFolder = await mkdtemp(join(tmpdir(), 't-flow-trust-'));
    await mkdir(join(gitFolder, 't-flow'));
    await use(join(gitFolder, 't-flow', 't-flow.db'));
    await rm(gitFolder, { recursive: true, force: true });
  },
});

/** Keeps a board as a version with these migrations did, which was told to trust this place. */
function keepBoard(file: string, migrations: readonly Migration[], trusted: string | null): void {
  const board = new Database(file);
  board.migrate(migrations);
  if (trusted) giveTrust(board, trusted);
  board.close();
}

/** Trust as an earlier version noted it, or as this one does. */
function giveTrust(board: Database, gitFolder: string): void {
  if (!board.has('repositories')) {
    board.run('INSERT INTO trust (git_folder, given_at) VALUES (?, ?)', gitFolder, 'then');
    return;
  }
  const record = { id: 'repo', name: 'repo', root: '/repo', remote: null, boardTaken: null };
  new RegisterRepository(board).insert({ ...record, gitFolder });
  new TrustRepository(board).keep('repo', { gitFolder, mark: 'its mark' }, 'now');
}

/** A checkout of the repository with this git folder. `isListed`: git has it on its list of them. */
const checkoutOf = (gitFolder: string, isListed = true) => ({
  gitFolder,
  isListed: async () => isListed,
});

const trustIn = (file: string) =>
  new TrustFromBefore(new StateFolder(dirname(dirname(file))), new ChildProcessCommands());

describe('the trust an earlier version was given', () => {
  test('covers the repository it was given to, at its place, and the board stays as it was', async ({
    file,
  }) => {
    keepBoard(file, FROM_BEFORE, HERE);
    const before = await readFile(file);

    expect(await trustIn(file).covers(checkoutOf(HERE))).toBe(true);

    expect(await readFile(file)).toEqual(before);
  });

  test('covers no copy of it at another place', async ({ file }) => {
    keepBoard(file, FROM_BEFORE, HERE);

    expect(await trustIn(file).covers(checkoutOf('/copy/.git'))).toBe(false);
  });

  test('covers no folder that only says it is a checkout of it', async ({ file }) => {
    keepBoard(file, FROM_BEFORE, HERE);

    expect(await trustIn(file).covers(checkoutOf(HERE, false))).toBe(false);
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

    expect(await trustIn(file).covers(checkoutOf(HERE))).toBe(true);
  });
});

describe('what is no such trust', () => {
  test('is that given to this version: its question is not about the files of the checkout', async ({
    file,
  }) => {
    keepBoard(file, MIGRATIONS, HERE);

    await expect(trustIn(file).covers(checkoutOf(HERE))).rejects.toThrow(
      'it was not made by T-Flow',
    );
  });

  test('is a board that this version has taken over since, though an earlier one was trusted', async ({
    file,
  }) => {
    keepBoard(file, FROM_BEFORE, HERE);
    keepBoard(file, MIGRATIONS, null);

    await expect(trustIn(file).covers(checkoutOf(HERE))).rejects.toThrow(
      'it was not made by T-Flow',
    );
  });

  test('is a board of a version that did not ask, one just begun, and none at all', async ({
    file,
  }) => {
    expect(await trustIn(file).covers(checkoutOf(HERE))).toBe(false);
    new DatabaseSync(file).close();
    expect(await trustIn(file).covers(checkoutOf(HERE))).toBe(false);

    keepBoard(
      file,
      FROM_BEFORE.filter(({ id }) => id < 7),
      null,
    );

    expect(await trustIn(file).covers(checkoutOf(HERE))).toBe(false);
  });
});
