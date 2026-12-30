import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Start } from './start.js';

When('the human starts T-Flow', async (world: TFlowWorld) => {
  await world.its(Start).attempt();
});

Then('T-Flow starts, and says {string}', async (world: TFlowWorld, words: string) => {
  const { server } = await world.tFlow();
  expect(server.output).toContain('listening at');
  expect(server.output).toContain(words);
});

/** All that it says, and nothing besides. */
Then('T-Flow does not start, and says:', (world: TFlowWorld, words: DocString) => {
  expect(world.its(Start).refusal.trim()).toBe(`${words}`);
});

Then('T-Flow does not start, and says {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(Start).refusal).toContain(words);
});

Then('T-Flow starts, and nothing is wrong with the flows file', async (world: TFlowWorld) => {
  const { api, server } = await world.tFlow();
  expect(server.output).toContain('listening at');
  expect((await api.flows()).problem).toBeNull();
});
