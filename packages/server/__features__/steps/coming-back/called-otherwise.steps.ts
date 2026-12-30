import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { OldBoardFolder } from '../../fakes/old-boards.js';
import { BoardByItself } from '../repositories/board-by-itself.js';

// Repositories of a board by itself whose place is called something else now, and those that were moved
// before there was one board.

const its = (world: TFlowWorld) => world.its(BoardByItself);

/** The folder that T-Flow gives to an agent that starts now. */
Then(
  'an agent of {string} would go to work in {string}',
  async (world: TFlowWorld, title: string, folder: string) => {
    const { workplaces } = await its(world).board();
    const { id } = its(world).workBefore(title);
    expect(await workplaces.forAgent(id)).toBe(await its(world).path(folder));
  },
);

Then(
  'no agent of {string} of the board is found to have lost its worktree',
  async (world: TFlowWorld, id: string) => {
    const { workplaces } = await its(world).board();
    expect(await workplaces.lostIn([id])).toEqual(new Map());
  },
);

Given('somebody deleted the worktree of {string}', (world: TFlowWorld, title: string) =>
  its(world).deleteWorktreeOf(title),
);

/** Those that git has on its list, whether they are there or not. */
Then(
  'git lists {int} worktree(s) of the repository in {string}, beside its main checkout',
  async (world: TFlowWorld, count: number, folder: string) => {
    const listed = await its(world).git(folder, 'worktree', 'list', '--porcelain');
    expect(listed.match(/^worktree /gm)).toHaveLength(count + 1);
  },
);

Then(
  '{string} of the board is said to be in {string}, and {string} in {string}',
  async (world: TFlowWorld, one: string, folder: string, other: string, itsFolder: string) => {
    const [first, second] = [await its(world).onBoard(one), await its(world).onBoard(other)];
    expect(first.shown.directory).toBe(await its(world).path(folder));
    expect(second.shown.directory).toBe(await its(world).path(itsFolder));
  },
);

Then(
  'T-Flow has found {string} of the board in {string}',
  async (world: TFlowWorld, id: string, folder: string) => {
    expect(its(world).openedIn(folder)).toBe(await its(world).onBoard(id));
  },
);

Then('{string} of the board is ready', async (world: TFlowWorld, id: string) => {
  expect((await its(world).onBoard(id)).standing).toBe('ready');
});

// Boards of an earlier version

/** The worktree is where that version put it, in the folder of the repository. */
Given(
  'a repository in {string} with the board of an earlier version, and its work {string} with a worktree',
  async (world: TFlowWorld, folder: string, title: string) => {
    const board = its(world);
    await board.makeRepository(folder);
    const name = title.toLowerCase().replaceAll(' ', '-');
    const branch = `tf/${name}`;
    const worktree = await board.path(`${folder}/.t-flow/worktrees/tf-${name}`);
    await board.git(folder, 'worktree', 'add', '-b', branch, worktree);
    new OldBoardFolder(await board.path(`${folder}/.git`))
      .trusted()
      .work('w1', { title, branch, worktree })
      .close();
    await board.keep(title, { id: 'w1', worktree });
  },
);

Given(
  'git has a worktree by the name {string} in {string} by now that was somewhere else',
  async (world: TFlowWorld, name: string, folder: string) => {
    const kept = await its(world).path(`${folder}/.git/worktrees/${name}/gitdir`);
    await writeFile(kept, '/elsewhere/.git\n');
  },
);

/** What git had of the worktree is copied into the stranger's repository, and its board has work there. */
Given(
  "a stranger's repository in {string}, whose board and whose git folder say that the worktree of {string} is one of theirs",
  async (world: TFlowWorld, folder: string, title: string) => {
    const board = its(world);
    const { worktree, link } = board.workBefore(title);
    const [, kept = ''] = /^gitdir: (.+)$/m.exec(link) ?? [];
    const [mine, name = ''] = kept.split('/.git/worktrees/');
    expect(worktree).toContain(mine);
    await board.makeRepository(folder);
    const theirs = await board.path(`${folder}/.git/worktrees/${name}`);
    await mkdir(dirname(theirs), { recursive: true });
    await cp(kept, theirs, { recursive: true });
    new OldBoardFolder(await board.path(`${folder}/.git`)).work('w2', { worktree }).close();
  },
);

Then(
  'the file ".git" in {string} says what it said before, as the link of the worktree of {string}',
  async (world: TFlowWorld, folder: string, title: string) => {
    expect(await its(world).read(`${folder}/.git`)).toBe(its(world).workBefore(title).link);
  },
);
