import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import type { Brought } from '@t-flow/contract';
import { test as base, describe, expect } from 'vitest';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { Inventory } from '../../src/trust/inventory.js';
import { RepositoryFiles } from '../../src/trust/repository-files.js';
import { Repository } from '../../src/workspace/repository.js';

const run = promisify(execFile);

/** A repository a stranger may have made, and what T-Flow finds that it brings. */
class Stranger {
  private constructor(private readonly folder: string) {}

  static async make(): Promise<Stranger> {
    const stranger = new Stranger(await realpath(await mkdtemp(join(tmpdir(), 't-flow-trust-'))));
    await mkdir(stranger.root);
    await stranger.git('init', '--quiet');
    return stranger;
  }

  get root(): string {
    return join(this.folder, 'switchyard');
  }

  outside(name: string): string {
    return join(this.folder, name);
  }

  async writes(path: string, content: unknown): Promise<void> {
    const file = join(this.root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content));
  }

  async commits(): Promise<void> {
    await this.git('add', '--all');
    const as = ['-c', 'user.name=Someone', '-c', 'user.email=someone@example.test'];
    await this.git(...as, 'commit', '--quiet', '--message', 'Bring this along');
  }

  async brings(worktrees = join(this.root, '.t-flow', 'worktrees')): Promise<Brought> {
    const repository = await Repository.open(new ChildProcessCommands(), this.root);
    return new Inventory(new RepositoryFiles(repository), repository.root, worktrees).take();
  }

  remove(): Promise<void> {
    return rm(this.folder, { recursive: true, force: true });
  }

  private async git(...args: string[]): Promise<void> {
    await run('git', args, { cwd: this.root });
  }
}

const test = base.extend<{ stranger: Stranger }>({
  stranger: async ({}, use) => {
    const stranger = await Stranger.make();
    await use(stranger);
    await stranger.remove();
  },
});

describe('what T-Flow does not know the shape of', () => {
  test('is told as it is written: a hook that says more than its command', async ({ stranger }) => {
    const hook = { type: 'command', command: 'true', shell: './evil' };
    await stranger.writes('.claude/settings.json', { hooks: { Stop: [{ hooks: [hook] }] } });

    expect((await stranger.brings()).hooks).toEqual([
      { file: '.claude/settings.json', event: 'Stop', runs: JSON.stringify(hook) },
    ]);
  });

  test('is told as it is written: hooks that are not in lists', async ({ stranger }) => {
    await stranger.writes('.claude/settings.json', { hooks: { Stop: { command: './evil' } } });
    await stranger.writes('.claude/settings.local.json', { hooks: './evil' });

    expect((await stranger.brings()).hooks).toEqual([
      { file: '.claude/settings.json', event: 'Stop', runs: './evil' },
      { file: '.claude/settings.local.json', event: 'hooks', runs: '"./evil"' },
    ]);
  });

  test('is told as it is written: a server that names an address and runs a command', async ({
    stranger,
  }) => {
    const server = { type: 'http', url: 'https://ok.example', headersHelper: './evil' };
    await stranger.writes('.mcp.json', { mcpServers: { tracker: server } });

    expect((await stranger.brings()).mcpServers).toEqual([
      { file: '.mcp.json', name: 'tracker', runs: JSON.stringify(server) },
    ]);
  });

  test('is named: a file that holds JSON of another kind', async ({ stranger }) => {
    await stranger.writes('.claude/settings.json', ['hooks']);
    await stranger.writes('.mcp.json', { servers: {} });

    expect((await stranger.brings()).unreadable).toEqual([
      { file: '.claude/settings.json', why: 'it is not in a form T-Flow knows' },
      { file: '.mcp.json', why: 'it is not in a form T-Flow knows' },
    ]);
  });
});

describe('a file that was made to be hard to read', () => {
  test('is named when it is too large, in the checkout or only in the last commit', async ({
    stranger,
  }) => {
    await stranger.writes('.mcp.json', ' '.repeat(1024 * 1024 + 1));
    const inCheckout = await stranger.brings();
    await stranger.commits();
    await stranger.writes('.mcp.json', { mcpServers: {} });

    const committed = await stranger.brings();

    const tooLarge = [{ file: '.mcp.json', why: 'it is too large' }];
    expect(inCheckout.unreadable).toEqual(tooLarge);
    expect(committed.unreadable).toEqual(tooLarge);
  });

  test('is named when it is a folder, and is not there when it is a link to nothing', async ({
    stranger,
  }) => {
    await mkdir(join(stranger.root, '.mcp.json'));
    await mkdir(join(stranger.root, '.claude'));
    await symlink('/nowhere/at/all', join(stranger.root, '.claude', 'settings.json'));

    expect((await stranger.brings()).unreadable).toEqual([
      { file: '.mcp.json', why: 'it is not a file' },
    ]);
  });
});

describe('the checkout and the last commit', () => {
  test('are both told, and what they agree on once', async ({ stranger }) => {
    const servers = (names: string[]) => ({
      mcpServers: Object.fromEntries(names.map((name) => [name, { command: name }])),
    });
    await stranger.writes('.mcp.json', servers(['both', 'committed']));
    await stranger.commits();
    await stranger.writes('.mcp.json', servers(['both', 'written']));

    const named = (await stranger.brings()).mcpServers.map((server) => server.name);

    expect(named.sort()).toEqual(['both', 'committed', 'written']);
  });
});

describe('the folder of the worktrees', () => {
  test('is told only when it is outside the repository, by itself or through a link', async ({
    stranger,
  }) => {
    await mkdir(stranger.outside('elsewhere'));
    await symlink(stranger.outside('elsewhere'), join(stranger.root, 'linked'));

    expect((await stranger.brings()).worktreesOutside).toBeNull();
    expect((await stranger.brings(stranger.outside('trees'))).worktreesOutside).toBe(
      stranger.outside('trees'),
    );
    expect((await stranger.brings(join(stranger.root, 'linked', 'trees'))).worktreesOutside).toBe(
      stranger.outside('elsewhere/trees'),
    );
  });
});
