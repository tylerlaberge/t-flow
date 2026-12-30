import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { Workspace } from '../../../src/workspace/workspace.js';
import { BoardByItself } from '../repositories/board-by-itself.js';
import { MadeWorktrees } from './made-worktrees.js';

// A worktree that T-Flow makes anew, for a board by itself. "There" is in that worktree. The board is not told
// of it, as it would be by a server.

const its = (world: TFlowWorld) => world.its(BoardByItself);
const made = (world: TFlowWorld) => world.its(MadeWorktrees);

When('T-Flow makes the worktree of {string} anew', (world: TFlowWorld, title: string) =>
  made(world).anew(title),
);

When(
  'T-Flow makes the worktree of {string} anew in the repository in {string}',
  (world: TFlowWorld, title: string, folder: string) => made(world).anew(title, 1, folder),
);

When(
  'T-Flow is asked twice at the same moment to make the worktree of {string} anew',
  (world: TFlowWorld, title: string) => made(world).anew(title, 2),
);

/** The board still says that it is where it was. */
Given(
  'T-Flow made the worktree of {string} anew, and was cut off before the board said so',
  async (world: TFlowWorld, title: string) => {
    const before = await made(world).workspaceOf(title);
    await made(world).anew(title);
    expect(existsSync(made(world).workspace.worktree)).toBe(true);
    expect(await made(world).workspaceOf(title)).toEqual(before);
  },
);

When('T-Flow takes back the worktree that it made', (world: TFlowWorld) => made(world).takeBack());

Then('that is in {string}', async (world: TFlowWorld, folder: string) => {
  expect(made(world).workspace.worktree).toBe(await its(world).path(folder));
});

async function isIn(world: TFlowWorld, one: Workspace | null, folder: string, branch: string) {
  expect(one).toMatchObject({ worktree: await its(world).path(folder), branch });
  expect(await its(world).git(folder, 'branch', '--show-current')).toBe(branch);
}

Then(
  'that is in {string}, with the branch {string} checked out',
  (world: TFlowWorld, folder: string, branch: string) =>
    isIn(world, made(world).workspace, folder, branch),
);

Then(
  'both times that is in {string}, with the branch {string} checked out',
  async (world: TFlowWorld, folder: string, branch: string) => {
    expect(made(world).all).toHaveLength(2);
    for (const one of made(world).all) await isIn(world, one, folder, branch);
  },
);

Then(
  'the file {string} there says {string}',
  async (world: TFlowWorld, file: string, text: string) => {
    expect(await readFile(join(made(world).workspace.worktree, file), 'utf8')).toBe(text);
  },
);

Then('the last commit there is {string}', async (world: TFlowWorld, message: string) => {
  const { git } = await its(world).disk();
  expect(await git(made(world).workspace.worktree, 'log', '-1', '--format=%s')).toBe(message);
});

Then('T-Flow says that there is no such branch, and makes none', (world: TFlowWorld) => {
  expect(made(world).all).toEqual([null]);
});

Then('nothing is in {string}', async (world: TFlowWorld, folder: string) => {
  expect(existsSync(await its(world).path(folder))).toBe(false);
});

/** As an editor wrote it, with the end of its line. */
Then(
  'the file {string} in {string} says {string}',
  async (world: TFlowWorld, file: string, folder: string, text: string) => {
    expect(await its(world).read(`${folder}/${file}`)).toBe(`${text}\n`);
  },
);

/** It is what leads to that commit, which is on no branch. */
Then(
  'git still has a worktree in {string} on its list, at the commit {string}',
  async (world: TFlowWorld, folder: string, message: string) => {
    const place = await its(world).path(folder);
    const listed = await its(world).git('switchyard', 'worktree', 'list', '--porcelain');
    const entry = listed.split('\n\n').find((one) => one.startsWith(`worktree ${place}\n`));
    const [, commit = ''] = /^HEAD (.+)$/m.exec(entry ?? '') ?? [];
    expect(await its(world).git('switchyard', 'log', '-1', '--format=%s', commit)).toBe(message);
  },
);
