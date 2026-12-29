import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';

// What is left of work that is finished.

Then('the work has no worktree any more, and git knows of none', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  expect((await world.workNow()).worktree).toBeNull();
  expect(await project.worktrees()).toEqual([]);
});

Then('git still has the branch of the work', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  expect(await project.branches()).toContain((await world.workNow()).branch);
});
