import { rm } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

/** Where the worktree was that a scenario had deleted. */
class DeletedWorktree {
  path = '';
}

When(
  'T-Flow restarts, and the worktree of the work was deleted meanwhile',
  async (world: TFlowWorld) => {
    const { server } = await world.tFlow();
    const { worktree } = await world.workNow();
    if (!worktree) throw new Error('The work has no worktree.');
    world.its(DeletedWorktree).path = worktree;
    await server.stop();
    await rm(worktree, { recursive: true });
    await server.start();
  },
);

/** It names the place where the worktree was. */
Then('the work failed, since its worktree is gone', async (world: TFlowWorld) => {
  const { path } = world.its(DeletedWorktree);
  const { state, failure } = await world.workNow();
  expect(state).toBe('failed');
  expect(failure).toContain(`Its worktree is gone: ${path}.`);
});
