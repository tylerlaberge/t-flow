import { chmod } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { withKeys } from './with-keys.js';

// Work that failed, where the key of T-Flow was in what somebody said of it.

Given('the hook of the repository lets git make worktrees again', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  const hook = '.git/hooks/post-checkout';
  expect(await project.exists(hook)).toBe(true);
  await project.write(hook, '#!/bin/sh\nexit 0\n');
  await chmod(project.path(hook), 0o755);
});

When('its agent fails, and says {string}', async (world: TFlowWorld, words: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).fails(await withKeys(world, words));
});

Then(
  'the reason why the work failed has the words {string}',
  async (world: TFlowWorld, words: string) => {
    expect(await world.workNow()).toMatchObject({
      state: 'failed',
      failure: expect.stringContaining(words),
    });
  },
);

/** All that the API says of the work, and every line of its session, those that its agent was told included. */
Then(
  '{string} is nowhere in the work and its session',
  async (world: TFlowWorld, written: string) => {
    const { api } = await world.tFlow();
    const said = [await world.workNow(), await api.session(world.work.id)];
    expect(JSON.stringify(said)).not.toContain(await withKeys(world, written));
  },
);

Then('{string} is nowhere in the refusal', async (world: TFlowWorld, written: string) => {
  const { message, details } = world.request.refusal;
  expect(JSON.stringify({ message, details })).not.toContain(await withKeys(world, written));
});
