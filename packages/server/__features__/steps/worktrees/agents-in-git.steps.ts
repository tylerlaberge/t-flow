import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { BoardByItself } from '../repositories/board-by-itself.js';

// What agents and the human did with git before a worktree went, for a board by itself. A slash between two
// words offers a choice in a step, unless there is a backslash before it.

const its = (world: TFlowWorld) => world.its(BoardByItself);

/** Runs git in the worktree of a piece of work, wherever the board says that is. */
async function gitOf(world: TFlowWorld, title: string, ...args: string[]): Promise<string> {
  const { worktree } = await its(world).workNow(title);
  return (await its(world).disk()).git(worktree ?? '', ...args);
}

async function writesFor(world: TFlowWorld, title: string, file: string, text: string) {
  const { worktree } = await its(world).workNow(title);
  await writeFile(join(worktree ?? '', file), text);
  await gitOf(world, title, 'add', file);
}

async function commits(world: TFlowWorld, title: string, message: string): Promise<void> {
  await gitOf(world, title, 'commit', '--quiet', '--allow-empty', '--message', message);
}

Given(
  'the agent of {string} committed the file {string}, which says {string}',
  async (world: TFlowWorld, title: string, file: string, text: string) => {
    await writesFor(world, title, file, text);
    await commits(world, title, `Write ${file}`);
  },
);

Given(
  'the agent of {string} committed {string}',
  (world: TFlowWorld, title: string, message: string) => commits(world, title, message),
);

Given(
  'the agent of {string} staged the new file {string}, and did not commit it',
  (world: TFlowWorld, title: string, file: string) =>
    writesFor(world, title, file, 'Not committed yet.\n'),
);

Given(
  'the agent of {string} made the branch {string}, and committed {string} there',
  async (world: TFlowWorld, title: string, branch: string, message: string) => {
    await gitOf(world, title, 'checkout', '--quiet', '-b', branch);
    await commits(world, title, message);
  },
);

Given(
  'the agent of {string} had no branch checked out, and committed {string}',
  async (world: TFlowWorld, title: string, message: string) => {
    await gitOf(world, title, 'checkout', '--quiet', '--detach');
    await commits(world, title, message);
  },
);

/** For as long as that branch is checked out nowhere. */
Given(
  'the agent of {string} checked out the branch {string}',
  async (world: TFlowWorld, title: string, branch: string) => {
    await gitOf(world, title, 'checkout', '--quiet', branch);
  },
);

/** The file of the work's branch is in the way of one by the same name, which another branch has. */
Given(
  'a rebase of the branch of {string} stopped at another file {string}, which says {string}',
  async (world: TFlowWorld, title: string, file: string, text: string) => {
    const { branch } = await its(world).workNow(title);
    await gitOf(world, title, 'checkout', '--quiet', '-b', 'theirs', 'HEAD~1');
    await writesFor(world, title, file, text);
    await commits(world, title, 'Theirs');
    await gitOf(world, title, 'checkout', '--quiet', branch ?? '');
    await expect(gitOf(world, title, 'rebase', 'theirs')).rejects.toThrow();
    expect(await gitOf(world, title, 'status')).toContain('rebase in progress');
  },
);

// What becomes of the worktree, and of its branch

/** `.git` in it, which leads to what git has of it. Without that the rest are files like any others. */
Given(
  'the link of the worktree of {string} was deleted, and its other files are still there',
  async (world: TFlowWorld, title: string) => {
    const { worktree } = await its(world).workNow(title);
    await rm(join(worktree ?? '', '.git'));
  },
);

async function removedByGit(world: TFlowWorld, title: string) {
  const { worktree, branch, repository } = await its(world).workNow(title);
  const { root } = (await its(world).onBoard(repository)).record;
  const git = async (...args: string[]) => (await its(world).disk()).git(root, ...args);
  await git('worktree', 'remove', worktree ?? '');
  return { git, branch: branch ?? '' };
}

Given('somebody had git remove the worktree of {string}', (world: TFlowWorld, title: string) =>
  removedByGit(world, title),
);

Given(
  'somebody had git remove the worktree of {string}, and its branch',
  async (world: TFlowWorld, title: string) => {
    const { git, branch } = await removedByGit(world, title);
    await git('branch', '-D', branch);
  },
);

Given(
  'the human had git lock the worktree of {string}',
  async (world: TFlowWorld, title: string) => {
    const { worktree } = await its(world).workNow(title);
    await gitOf(world, title, 'worktree', 'lock', worktree ?? '');
  },
);

/** git moves each there, and the board says so too. */
Given(
  'the worktrees of {string} and {string} are in {string} and {string}, where the settings had them before',
  async (world: TFlowWorld, one: string, other: string, place: string, itsPlace: string) => {
    for (const [title, folder] of [
      [one, place],
      [other, itsPlace],
    ] as const) {
      const { worktree } = await its(world).workNow(title);
      const to = await its(world).path(folder);
      await mkdir(dirname(to), { recursive: true });
      await gitOf(world, title, 'worktree', 'move', worktree ?? '', to);
      await its(world).saysWorktreeIsIn(title, folder);
    }
  },
);

/** The commit has an id, and nobody has what it leads to. */
Given(
  'the branch {string} in {string} leads to a commit that git does not have',
  async (world: TFlowWorld, branch: string, folder: string) => {
    const place = await its(world).path(`${folder}/.git/refs/heads/${branch}`);
    await writeFile(place, `${'0'.repeat(39)}1\n`);
  },
);

// The human, in the repository

Given(
  'the human checked out the branch {string} in {string}, the checkout of the repository',
  async (world: TFlowWorld, branch: string, folder: string) => {
    await its(world).git(folder, 'checkout', '--quiet', branch);
  },
);

Given(
  'the human checked out the branch {string} in {string}, a worktree of their own',
  async (world: TFlowWorld, branch: string, folder: string) => {
    const place = await its(world).path(folder);
    await its(world).git('switchyard', 'worktree', 'add', '--quiet', place, branch);
  },
);

Given(
  'the human committed {string} in {string}',
  async (world: TFlowWorld, message: string, folder: string) => {
    await its(world).git(folder, 'commit', '--quiet', '--allow-empty', '--message', message);
  },
);

/** Its remote is the folder that it was cloned from, as git clone writes it. */
Given(
  'the human cloned {string} into {string}, and trusts the repository there',
  async (world: TFlowWorld, from: string, to: string) => {
    await its(world).git('.', 'clone', '--quiet', from, to);
    await its(world).trustsWhatIsIn(to);
  },
);

/** The branches of a repository, or those that its remote had when it was last asked. */
async function hasBranch(world: TFlowWorld, folder: string, ref: string): Promise<boolean> {
  const found = await its(world).git(folder, 'for-each-ref', '--format=%(refname)', ref);
  return found === ref;
}

Given(
  'the repository in {string} has the branch {string} only as it was pushed',
  async (world: TFlowWorld, folder: string, branch: string) => {
    expect(await hasBranch(world, folder, `refs/remotes/origin/${branch}`)).toBe(true);
    expect(await hasBranch(world, folder, `refs/heads/${branch}`)).toBe(false);
  },
);

Then(
  'the repository in {string} has the branch {string} itself',
  async (world: TFlowWorld, folder: string, branch: string) => {
    expect(await hasBranch(world, folder, `refs/heads/${branch}`)).toBe(true);
  },
);

Then(
  'the last commit of the branch {string} in {string} is {string}',
  async (world: TFlowWorld, branch: string, folder: string, message: string) => {
    expect(await its(world).git(folder, 'log', '-1', '--format=%s', branch)).toBe(message);
  },
);

Then(
  'git says in {string} that this is the branch {string}',
  async (world: TFlowWorld, folder: string, branch: string) => {
    expect(await its(world).git(folder, 'branch', '--show-current')).toBe(branch);
  },
);
