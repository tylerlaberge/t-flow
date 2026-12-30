import { readdir } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';
import { BoardByItself } from '../repositories/board-by-itself.js';

// Links in the git folder of a repository, beside a board by itself, and what they lead to.

const its = (world: TFlowWorld) => world.its(BoardByItself);

Then('the folder {string} is still empty', async (world: TFlowWorld, folder: string) => {
  expect(await readdir(await its(world).path(folder))).toEqual([]);
});

Then(
  'the mark in {string} is still the one that T-Flow left there',
  async (world: TFlowWorld, folder: string) => {
    const mark = await its(world).read(`${folder}/.git/t-flow/mark`);
    expect(mark).toBe(its(world).markBefore(folder));
  },
);

Then('the human trusts no repository of the board', async (world: TFlowWorld) => {
  expect((await its(world).board()).rows('trust')).toEqual([]);
});
