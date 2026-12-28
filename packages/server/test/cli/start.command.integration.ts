import { execFile } from 'node:child_process';
import { access, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { test as base, describe, expect } from 'vitest';
import type { CommandSetting } from '../../src/cli/command.js';
import { StartCommand } from '../../src/cli/start.command.js';
import { Terminal } from '../../src/cli/terminal.js';
import type { Machine } from '../../src/server/t-flow-server.js';
import { Database } from '../../src/store/database.js';
import { MIGRATIONS } from '../../src/store/migrations/index.js';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { TrustRepository } from '../../src/trust/trust.repository.js';
import { NumberedIds } from '../fakes/numbered-ids.js';
import { TickingClock } from '../fakes/ticking-clock.js';

const run = promisify(execFile);

class SilentTerminal extends Terminal {
  readonly said: string[] = [];
  say(line: string): void {
    this.said.push(line);
  }
  complain(): void {}
}

/** A repository that an earlier version of T-Flow was trusted with, and a developer with no home folder. */
const test = base.extend<{ disk: string }>({
  disk: async ({}, use) => {
    const disk = await realpath(await mkdtemp(join(tmpdir(), 't-flow-start-')));
    const root = join(disk, 'switchyard');
    await mkdir(join(root, '.t-flow'), { recursive: true });
    await run('git', ['init', '--quiet'], { cwd: root });
    await mkdir(join(root, '.git', 't-flow'));
    const board = new Database(join(root, '.git', 't-flow', 't-flow.db'));
    board.migrate(MIGRATIONS.filter(({ id }) => id <= 7));
    new TrustRepository(board).keep(join(root, '.git'), '2026-12-28T12:00:00.000Z');
    board.close();
    await use(disk);
    await rm(disk, { recursive: true, force: true });
  },
});

/** Starts T-Flow there, on settings that are refused: no server is ever made. */
async function refusalOf(disk: string): Promise<string> {
  const commands = new ChildProcessCommands();
  const terminal = new SilentTerminal();
  const setting: CommandSetting = {
    directory: join(disk, 'switchyard'),
    environment: {},
    userHome: join(disk, 'dana'),
    terminal,
    commands,
  };
  const machine: Machine = {
    commands,
    clock: new TickingClock(),
    ids: new NumberedIds(),
    log: { error: () => {} },
  };
  const refusal = await new StartCommand(setting, machine)
    .run({ port: 0, open: false, allowsBypass: false })
    .then(
      () => 'It started.',
      (error: Error) => error.message,
    );
  expect(terminal.said).toEqual([]);
  return refusal;
}

const isThere = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

describe('settings that would come along from the checkout of a repository trusted before', () => {
  for (const { what, settings, why } of [
    { what: 'bypass', settings: 'permissions: bypass', why: 'sets agents.permissions to bypass' },
    { what: 'puppets', settings: 'runtime: puppet', why: 'sets agents.runtime to puppet' },
    { what: 'what is not valid', settings: 'limit: none', why: 'is not valid' },
  ]) {
    test(`need the same consent as any: with ${what} nothing starts, and nothing is copied`, async ({
      disk,
    }) => {
      const file = join(disk, 'switchyard', '.t-flow', 'settings.yaml');
      await writeFile(file, `agents:\n  ${settings}\n`);

      const refusal = await refusalOf(disk);

      expect(refusal).toContain(`.t-flow/settings.yaml ${why}`);
      expect(refusal).not.toContain('~/.t-flow/settings.yaml');
      expect(await isThere(join(disk, 'dana', '.t-flow'))).toBe(false);
    });
  }
});
