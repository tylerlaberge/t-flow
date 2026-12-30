import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given } from 'quickpickle';
import { expect } from 'vitest';
import { RealAgents, SLOW } from './real-agent.js';

// A real agent whose repository is deleted and cloned again, and what it takes along.

Given(
  'a real agent at work by the flow {string}, on this:',
  async (world: TFlowWorld, flow: string, description: DocString) => {
    const agents = world.its(RealAgents);
    agents.begin();
    expect(await agents.add({ description: `${description}` }, flow)).toMatchObject({
      state: 'working',
    });
  },
);

/** The agent may have committed it by itself. */
Given('all that is in the worktree of the work was committed', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  const work = await world.workNow();
  await project.gitIn(work, 'add', '--all');
  await project.gitIn(work, 'commit', '--quiet', '--allow-empty', '--message', 'Greeting');
});

Given(
  'the work has come to fail, since its worktree is gone with the first copy',
  async (world: TFlowWorld) => {
    await expect.poll(async () => (await world.workNow()).state, SLOW).toBe('failed');
    expect((await world.workNow()).failure).toContain('Its worktree is gone');
  },
);
