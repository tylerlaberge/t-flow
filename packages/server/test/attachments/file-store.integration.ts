import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test as base, describe, expect } from 'vitest';
import { FileStore } from '../../src/attachments/file-store.js';

const test = base.extend<{ folder: string; files: FileStore }>({
  folder: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-files-'));
    await use(folder);
    await rm(folder, { recursive: true, force: true });
  },
  files: async ({ folder }, use) => {
    await use(new FileStore(join(folder, 'files'), join(folder, 'for-agents')));
  },
});

describe('a file attached to work', () => {
  test('is there for the agents of its repository, and in the folder of no other', async ({
    files,
  }) => {
    await files.keep('f1', 'log.txt', Readable.from('ok\n'));
    const path = files.pathFor('switchyard', 'f1', 'log.txt');

    expect(path.startsWith(files.openFor('switchyard'))).toBe(true);
    expect(await readFile(path, 'utf8')).toBe('ok\n');
    expect(await readdir(files.openFor('ledger'))).toEqual([]);
  });

  test('takes no more room for that: it is the same file', async ({ files }) => {
    await files.keep('f1', 'log.txt', Readable.from('ok\n'));

    const [kept, linked] = await Promise.all([
      stat(files.path('f1', 'log.txt')),
      stat(files.pathFor('switchyard', 'f1', 'log.txt')),
    ]);

    expect(linked.ino).toBe(kept.ino);
    expect(linked.mode & 0o777).toBe(0o600);
  });

  test('is gone in both places once it is thrown away', async ({ files }) => {
    await files.keep('f1', 'log.txt', Readable.from('ok\n'));
    const path = files.pathFor('switchyard', 'f1', 'log.txt');

    await files.discard('f1', 'switchyard');

    expect([existsSync(path), existsSync(files.path('f1', 'log.txt'))]).toEqual([false, false]);
  });
});
