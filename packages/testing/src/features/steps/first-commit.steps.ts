import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// A repository that git has just made: its files are there, and nothing is committed.

Given('the repository has no commits yet', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.git('update-ref', '-d', 'refs/heads/main');
  expect(await project.branches()).toEqual([]);
});

/** On the branch that is checked out. */
Given('the human makes/made a first commit', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.git('commit', '--quiet', '--message', 'Start switchyard');
});
