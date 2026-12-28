import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { HomeLock } from '../../src/server/home-lock.js';

const test = base.extend<{ file: string }>({
  file: async ({}, use) => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-lock-'));
    await use(join(folder, 'server.lock'));
    await rm(folder, { recursive: true, force: true });
  },
});

/** A program that takes the lock as a server does, says so, and lives on. */
const HOLDER = `
  const { DatabaseSync } = require('node:sqlite');
  const held = new DatabaseSync(process.argv[1], { timeout: 0 });
  try { held.exec('BEGIN EXCLUSIVE'); console.log('has it'); } catch { console.log('has it not'); }
  setInterval(() => held, 1000);
`;

async function another(file: string) {
  const child = spawn(process.execPath, ['--no-warnings', '-e', HOLDER, file]);
  const [said] = await once(child.stdout, 'data');
  return { child, said: String(said).trim() };
}

describe('the lock of a home folder', () => {
  test('is had by one server, whoever else asks, and by the next once that one lets go', ({
    file,
  }) => {
    expect(HomeLock.isTaken(file)).toBe(false);
    const first = HomeLock.take(file);

    expect(HomeLock.take(file)).toBeNull();
    expect(HomeLock.isTaken(file)).toBe(true);
    first?.release();

    expect(HomeLock.isTaken(file)).toBe(false);
    expect(HomeLock.take(file)).not.toBeNull();
  });

  test('ends with its server, however that ends', async ({ file }) => {
    const { child, said } = await another(file);
    expect(said).toBe('has it');
    expect(HomeLock.take(file)).toBeNull();

    child.kill('SIGKILL');
    await once(child, 'exit');

    expect(HomeLock.isTaken(file)).toBe(false);
    HomeLock.take(file)?.release();
  });

  test('is had by one of many that ask in the same instant', async ({ file }) => {
    HomeLock.take(file)?.release();

    const all = await Promise.all(Array.from({ length: 6 }, () => another(file)));
    for (const { child } of all) child.kill('SIGKILL');

    expect(all.filter(({ said }) => said === 'has it')).toHaveLength(1);
  });
});
