import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { BoardByItself } from '../repositories/board-by-itself.js';

// Repositories of a board by itself whose place is called something else now.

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
