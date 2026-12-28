import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { WorktreeBounds } from '../../../src/agents/claude/worktree-bounds.js';

/** A worktree on disk with a file of its own, beside a folder that is not the work's. */
interface Folders {
  worktree: string;
  elsewhere: string;
}

const test = base.extend<{ folders: Folders }>({
  folders: async ({}, use) => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 't-flow-bounds-')));
    const folders = { worktree: join(root, 'worktree'), elsewhere: join(root, 'elsewhere') };
    await mkdir(join(folders.worktree, 'src'), { recursive: true });
    await mkdir(folders.elsewhere);
    await writeFile(join(folders.worktree, 'src', 'limiter.ts'), '');
    await writeFile(join(folders.elsewhere, 'secrets.env'), '');
    await use(folders);
    await rm(root, { recursive: true, force: true });
  },
});

describe('a file of the work’s own', () => {
  test('is one that exists in the worktree', async ({ folders }) => {
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(join(folders.worktree, 'src', 'limiter.ts'))).toBe(true);
  });

  test('is one still to be written, in a folder still to be made', async ({ folders }) => {
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(join(folders.worktree, 'docs', 'new', 'plan.md'))).toBe(true);
  });
});

describe('not the work’s own', () => {
  test('a file outside the worktree', async ({ folders }) => {
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(join(folders.elsewhere, 'secrets.env'))).toBe(false);
  });

  test('a path that climbs out of the worktree', async ({ folders }) => {
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(`${folders.worktree}/src/../../elsewhere/secrets.env`)).toBe(false);
  });

  test('a file reached through a link that leads out of the worktree', async ({ folders }) => {
    await symlink(folders.elsewhere, join(folders.worktree, 'shared'));
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(join(folders.worktree, 'shared', 'secrets.env'))).toBe(false);
    expect(await bounds.holds(join(folders.worktree, 'shared', 'new-file.txt'))).toBe(false);
  });

  test('a file reached through a link that stays inside the worktree is the work’s', async ({
    folders,
  }) => {
    await symlink(join(folders.worktree, 'src'), join(folders.worktree, 'source'));
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(join(folders.worktree, 'source', 'limiter.ts'))).toBe(true);
  });

  test('git’s own files and Claude Code’s settings, even through a link', async ({ folders }) => {
    await mkdir(join(folders.worktree, '.git'));
    await symlink(join(folders.worktree, '.git'), join(folders.worktree, 'vcs'));
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(join(folders.worktree, '.git', 'config'))).toBe(false);
    expect(await bounds.holds(join(folders.worktree, '.claude', 'settings.json'))).toBe(false);
    expect(await bounds.holds(join(folders.worktree, 'vcs', 'config'))).toBe(false);
  });

  test('the worktree itself, and a path that is not whole', async ({ folders }) => {
    const bounds = new WorktreeBounds(folders.worktree);

    expect(await bounds.holds(folders.worktree)).toBe(false);
    expect(await bounds.holds('src/limiter.ts')).toBe(false);
  });
});
