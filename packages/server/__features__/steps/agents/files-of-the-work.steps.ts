import { mkdir, symlink } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { WorktreeBounds } from '../../../src/agents/claude/worktree-bounds.js';
import { Folders } from './folders.js';

Given(
  'a worktree that has the file {string} and the folder {string}',
  async (world: TFlowWorld, file: string, folder: string) => {
    const folders = world.its(Folders);
    await folders.write(`{worktree}/${file}`);
    await mkdir(await folders.place(`{worktree}/${folder}`));
  },
);

Given('a folder beside it that has the file {string}', async (world: TFlowWorld, file: string) => {
  await world.its(Folders).write(`{elsewhere}/${file}`);
});

Given(
  'the worktree has a link {string} that leads to {string}',
  async (world: TFlowWorld, name: string, target: string) => {
    const folders = world.its(Folders);
    await symlink(await folders.place(target), await folders.place(`{worktree}/${name}`));
  },
);

When('an agent wants to change {string}', async (world: TFlowWorld, path: string) => {
  const folders = world.its(Folders);
  const bounds = new WorktreeBounds(await folders.place('{worktree}'));
  folders.isOfTheWork = await bounds.holds(await folders.place(path));
});

Then("that is a file of the work's own", (world: TFlowWorld) => {
  expect(world.its(Folders).isOfTheWork).toBe(true);
});

Then("that is not a file of the work's own", (world: TFlowWorld) => {
  expect(world.its(Folders).isOfTheWork).toBe(false);
});
