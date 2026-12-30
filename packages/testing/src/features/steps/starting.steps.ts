import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

Given('there is room for {int} agent(s) at once', (world: TFlowWorld, agentLimit: number) => {
  world.startsWith({ agentLimit });
});

/** In `.t-flow/worktrees` of the repository. Otherwise they are outside of it, in the folder of the scenario. */
Given('the settings leave the worktrees where T-Flow puts them by itself', (world: TFlowWorld) => {
  world.startsWith({ usualWorktrees: true });
});

/** It is stopped as the human stops it, and started again in the same repository. */
Given('T-Flow restarts/restarted', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.restart();
  expect(server.running).toBe(true);
});

/** As a crash or a power cut ends it: it gets no chance to save anything. */
Given('T-Flow is/was killed, and starts/started again', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.crashAndRestart();
  expect(server.running).toBe(true);
});
