import { mkdir, rm, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { Repository } from '../../src/workspace/repository.js';
import { WorktreeKeeper } from '../../src/workspace/worktree-keeper.js';
import { Disk } from '../fakes/opened-board.js';

const test = base.extend<{
  disk: Disk;
  keeperOf: (name: string, folder?: string) => Promise<WorktreeKeeper>;
}>({
  disk: async ({}, use) => {
    const disk = await Disk.make();
    await use(disk);
    await disk.remove();
  },
  keeperOf: async ({ disk }, use) => {
    await use(async (name, folder) => {
      const root = await disk.repository(name);
      const repository = await Repository.open(new ChildProcessCommands(), root);
      return new WorktreeKeeper(repository, folder ?? join(root, '.t-flow/worktrees'));
    });
  },
});

const order = (title: string) => ({ title, issue: null, branch: null });

describe('what is at the path of a worktree', () => {
  test('is ours only when it is a worktree of this very repository', async ({ disk, keeperOf }) => {
    const [keeper, other] = [await keeperOf('switchyard'), await keeperOf('ledger')];
    const { worktree } = await keeper.make(order('Bump Node'));
    const theirs = (await other.make(order('Bump Node'))).worktree;
    await mkdir(join(disk.path, 'plain'));
    await symlink(worktree, join(disk.path, 'link'));

    expect(await keeper.fateOf(worktree)).toBe('ours');
    expect(await keeper.fateOf(theirs)).toBe('not-ours');
    expect(await keeper.fateOf(join(disk.path, 'switchyard'))).toBe('not-ours');
    expect(await keeper.fateOf(join(disk.path, 'plain'))).toBe('not-ours');
    expect(await keeper.fateOf(join(worktree, '..'))).toBe('not-ours');
    await rm(worktree, { recursive: true });
    expect(await keeper.fateOf(worktree)).toBe('gone');
  });
});

describe('two repositories whose worktrees go to one folder', () => {
  test('never get the same path, though they ask for it at the same moment', async ({
    disk,
    keeperOf,
  }) => {
    const folder = join(disk.path, 'worktrees');
    const keepers = [
      await keeperOf('one', folder),
      await keeperOf('two', folder),
      await keeperOf('three', folder),
    ];

    const made = await Promise.all(keepers.map((keeper) => keeper.make(order('Bump Node'))));

    expect(new Set(made.map(({ worktree }) => worktree)).size).toBe(3);
    for (const [index, keeper] of keepers.entries()) {
      expect(await keeper.fateOf(made[index]?.worktree ?? '')).toBe('ours');
    }
  });
});
