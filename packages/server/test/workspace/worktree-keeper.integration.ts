import { mkdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';
import { Repository } from '../../src/workspace/repository.js';
import type { Claims } from '../../src/workspace/workspace.js';
import { WorktreeKeeper } from '../../src/workspace/worktree-keeper.js';
import { Disk } from '../fakes/opened-board.js';

const test = base.extend<{
  disk: Disk;
  /** `as it is`: the repository is there already. */
  keeperOf: (
    name: string,
    folder?: string,
    repository?: 'new' | 'as it is',
    claims?: Claims,
  ) => Promise<WorktreeKeeper>;
}>({
  disk: async ({}, use) => {
    const disk = await Disk.make();
    await use(disk);
    await disk.remove();
  },
  keeperOf: async ({ disk }, use) => {
    await use(async (name, folder, which = 'new', claims = undefined) => {
      const root = which === 'new' ? await disk.repository(name) : join(disk.path, name);
      const repository = await Repository.open(new ChildProcessCommands(), root);
      return new WorktreeKeeper(repository, folder ?? join(root, '.t-flow/worktrees'), claims);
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

describe('work whose worktree is gone', () => {
  test('gets it anew from its branch, with what was committed there', async ({
    disk,
    keeperOf,
  }) => {
    const keeper = await keeperOf('switchyard');
    const made = await keeper.make(order('Bump Node'));
    await writeFile(join(made.worktree, 'done.txt'), 'Done.\n');
    await disk.git(made.worktree, 'add', '.');
    await disk.git(made.worktree, 'commit', '--quiet', '--message', 'Do it');
    await rm(made.worktree, { recursive: true });

    const anew = await keeper.anew(made, false);

    expect(anew).toEqual(made);
    expect(await keeper.fateOf(made.worktree)).toBe('ours');
    expect(await readFile(join(made.worktree, 'done.txt'), 'utf8')).toBe('Done.\n');
  });

  test('gets it from the branch as it was pushed, and none when that is nowhere', async ({
    disk,
    keeperOf,
  }) => {
    const first = await keeperOf('switchyard');
    const made = await first.make(order('Bump Node'));
    await disk.git(made.worktree, 'commit', '--quiet', '--allow-empty', '--message', 'Do it');
    await disk.git(disk.path, 'clone', '--quiet', 'switchyard', 'clone');
    const keeper = await keeperOf('clone', undefined, 'as it is');
    const nowhere = { ...made, branch: 'tf/never-pushed' };

    expect(await keeper.sourceOf(made.branch)).toBe('pushed');
    expect(await keeper.sourceOf(nowhere.branch)).toBeNull();
    expect(await keeper.anew(nowhere, false)).toBeNull();
    const anew = await keeper.anew(made, false);

    expect(anew?.worktree).toBe(join(disk.path, 'clone/.t-flow/worktrees/tf-bump-node'));
    expect(await disk.git(anew?.worktree ?? '', 'log', '-1', '--format=%s')).toBe('Do it');
    expect(await keeper.sourceOf(made.branch)).toBe('here');
  });

  // An agent may check out what it likes in its worktree. The branch of its work is what is gone on from.
  test('gets it from its branch too when its agent had another one checked out there', async ({
    disk,
    keeperOf,
  }) => {
    const keeper = await keeperOf('switchyard');
    const made = await keeper.make(order('Bump Node'));
    await disk.git(made.worktree, 'checkout', '--quiet', '-b', 'try-it');
    await disk.git(made.worktree, 'commit', '--quiet', '--allow-empty', '--message', 'Tried');
    await rm(made.worktree, { recursive: true });

    const anew = await keeper.anew(made, false);

    expect(anew).toEqual(made);
    expect(await disk.git(made.worktree, 'branch', '--show-current')).toBe(made.branch);
    expect(await disk.git(made.worktree, 'log', '-1', '--format=%s', 'try-it')).toBe('Tried');
  });

  test('gets one beside it when it was on no branch: git alone still leads to what was committed there', async ({
    disk,
    keeperOf,
  }) => {
    const keeper = await keeperOf('switchyard');
    const root = join(disk.path, 'switchyard');
    const made = await keeper.make(order('Bump Node'));
    await disk.git(made.worktree, 'checkout', '--quiet', '--detach');
    await disk.git(made.worktree, 'commit', '--quiet', '--allow-empty', '--message', 'Loose');
    const loose = await disk.git(made.worktree, 'rev-parse', 'HEAD');
    await rm(made.worktree, { recursive: true });

    const anew = await keeper.anew(made, false);

    expect(anew).toEqual({ ...made, worktree: `${made.worktree}-2` });
    expect(await disk.git(anew?.worktree ?? '', 'branch', '--show-current')).toBe(made.branch);
    const listed = await disk.git(root, 'worktree', 'list', '--porcelain');
    expect(listed).toContain(`worktree ${made.worktree}\nHEAD ${loose}`);
  });

  test('gets one beside it when the developer had git lock it, as for a disk that comes and goes', async ({
    disk,
    keeperOf,
  }) => {
    const keeper = await keeperOf('switchyard');
    const root = join(disk.path, 'switchyard');
    const made = await keeper.make(order('Bump Node'));
    await disk.git(root, 'worktree', 'lock', made.worktree);
    await rename(made.worktree, join(disk.path, 'unplugged'));

    const anew = await keeper.anew(made, false);

    expect(anew).toEqual({ ...made, worktree: `${made.worktree}-2` });
    await rename(join(disk.path, 'unplugged'), made.worktree);
    expect(await keeper.fateOf(made.worktree)).toBe('ours');
  });

  test('gets it when its branch was being rebased there', async ({ disk, keeperOf }) => {
    const keeper = await keeperOf('switchyard');
    const made = await keeper.make(order('Bump Node'));
    const commit = async (text: string) => {
      await writeFile(join(made.worktree, 'one.txt'), text);
      await disk.git(made.worktree, 'add', '.');
      await disk.git(made.worktree, 'commit', '--quiet', '--message', text);
    };
    await commit('Mine');
    await disk.git(made.worktree, 'checkout', '--quiet', '-b', 'theirs', 'HEAD~1');
    await commit('Theirs');
    await disk.git(made.worktree, 'checkout', '--quiet', made.branch);
    await expect(disk.git(made.worktree, 'rebase', 'theirs')).rejects.toThrow();
    await rm(made.worktree, { recursive: true });

    const anew = await keeper.anew(made, false);

    expect(await disk.git(anew?.worktree ?? '', 'log', '-1', '--format=%s')).toBe('Mine');
    expect(await disk.git(anew?.worktree ?? '', 'branch', '--show-current')).toBe(made.branch);
  });

  test('is in nobody’s way: new work gets a worktree though git still has the deleted one there', async ({
    disk,
    keeperOf,
  }) => {
    const keeper = await keeperOf('switchyard');
    const made = await keeper.make(order('Bump Node'));
    await rm(made.worktree, { recursive: true });
    await disk.git(join(disk.path, 'switchyard'), 'update-ref', '-d', `refs/heads/${made.branch}`);

    const next = await keeper.make(order('Bump Node'));

    expect(await keeper.fateOf(next.worktree)).toBe('ours');
  });

  test('leaves alone whatever lies at its place, and gets another', async ({ disk, keeperOf }) => {
    const keeper = await keeperOf('switchyard');
    const made = await keeper.make(order('Bump Node'));
    await rm(join(made.worktree, '.git'));
    await writeFile(join(made.worktree, 'notes.txt'), 'The only copy.\n');

    const anew = await keeper.anew(made, false);

    expect(anew?.worktree).toBe(`${made.worktree}-2`);
    expect(await readFile(join(made.worktree, 'notes.txt'), 'utf8')).toBe('The only copy.\n');
    expect(await disk.git(anew?.worktree ?? '', 'status', '--porcelain')).toBe('');
  });

  test('takes nothing from a worktree on a disk that is not plugged in: it is all there once that is back', async ({
    disk,
    keeperOf,
  }) => {
    const folder = join(disk.path, 'external/worktrees');
    const keeper = await keeperOf('switchyard', folder);
    const [made, other] = [
      await keeper.make(order('Bump Node')),
      await keeper.make(order('Write docs')),
    ];
    await writeFile(join(made.worktree, 'staged.txt'), 'Not committed yet.\n');
    await disk.git(made.worktree, 'add', '.');
    await rename(join(disk.path, 'external'), join(disk.path, 'unplugged'));
    // From now on they go elsewhere, as the developer does who has no such disk any more.
    const inside = await keeperOf('switchyard', undefined, 'as it is');

    const anew = await inside.anew(made, false);
    await inside.release({ ...other, worktree: anew?.worktree ?? '' }, false);
    await rename(join(disk.path, 'unplugged'), join(disk.path, 'external'));

    expect(anew?.worktree).toBe(join(disk.path, 'switchyard/.t-flow/worktrees/tf-bump-node'));
    expect(await keeper.fateOf(made.worktree)).toBe('ours');
    expect(await keeper.fateOf(other.worktree)).toBe('ours');
    expect(await disk.git(made.worktree, 'status', '--porcelain')).toBe('A  staged.txt');
  });

  test('does not go to where its branch is checked out by the developer: they work there', async ({
    disk,
    keeperOf,
  }) => {
    const keeper = await keeperOf('switchyard');
    const root = join(disk.path, 'switchyard');
    const [one, two] = [
      await keeper.make(order('Bump Node')),
      await keeper.make(order('Write docs')),
    ];
    await disk.git(root, 'worktree', 'remove', one.worktree);
    await disk.git(root, 'worktree', 'remove', two.worktree);
    const mine = join(disk.path, 'mine');
    await disk.git(root, 'worktree', 'add', '--quiet', mine, one.branch);
    await disk.git(root, 'checkout', '--quiet', two.branch);

    await expect(keeper.anew(one, false)).rejects.toThrow(`is checked out in ${mine}`);
    await expect(keeper.anew(two, false)).rejects.toThrow(`is checked out in ${root}`);
  });

  test('gets back the one that was made for it when nobody could say so any more', async ({
    keeperOf,
  }) => {
    const claimed = new Set<string>();
    const keeper = await keeperOf('switchyard', undefined, 'new', {
      branches: () => new Set(),
      worktrees: () => claimed,
    });
    const made = await keeper.make(order('Bump Node'));
    await rm(made.worktree, { recursive: true });
    const [first, second] = await Promise.all([keeper.anew(made, false), keeper.anew(made, false)]);
    expect(second).toEqual(first);

    // What other work has is not to be had, whatever branch its agent has checked out there.
    claimed.add(made.worktree);
    const another = { ...made, worktree: join(keeper.directory, 'another') };
    await expect(keeper.anew(another, false)).rejects.toThrow('is checked out in');
  });
});

describe('what other work on the board has', () => {
  test('is not given out again while it is gone: a branch, or a place', async ({ keeperOf }) => {
    const place = (keeper: WorktreeKeeper, name: string) => join(keeper.directory, name);
    const claims = { branches: new Set<string>(), worktrees: new Set<string>() };
    const keeper = await keeperOf('switchyard', undefined, 'new', {
      branches: () => claims.branches,
      worktrees: () => claims.worktrees,
    });
    claims.branches.add('tf/bump-node');
    claims.worktrees.add(place(keeper, 'tf-bump-node-2'));

    expect(await keeper.branchFor('Bump Node', null)).toBe('tf/bump-node-2');
    const made = await keeper.make(order('Bump Node'));
    expect(made).toMatchObject({
      branch: 'tf/bump-node-2',
      worktree: place(keeper, 'tf-bump-node-2-2'),
    });
    await expect(keeper.make({ ...order('Else'), branch: 'tf/bump-node' })).rejects.toThrow(
      'Other work on the board has the branch',
    );
  });
});

describe('the files of a worktree whose repository was deleted', () => {
  test('are cut off, also when git has another worktree by the name they had', async ({
    disk,
    keeperOf,
  }) => {
    const [outside, elsewhere] = [join(disk.path, 'outside'), join(disk.path, 'elsewhere')];
    const { worktree: stray } = await (await keeperOf('switchyard', outside)).make(
      order('Bump Node'),
    );
    await rm(join(disk.path, 'switchyard'), { recursive: true });

    const keeper = await keeperOf('switchyard', elsewhere);
    expect(await keeper.fateOf(stray)).toBe('cut-off');
    // The link in the old folder leads to what git has of this one now, and git takes it at its word.
    const { worktree } = await keeper.make(order('Bump Node'));
    expect(await disk.git(stray, 'branch', '--show-current')).toBe('tf/bump-node');

    expect(await keeper.fateOf(stray)).toBe('cut-off');
    expect(await keeper.fateOf(worktree)).toBe('ours');
  });
});
