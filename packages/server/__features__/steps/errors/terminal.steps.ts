import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';

Given('the terminal that T-Flow was started in was shut', async (world: TFlowWorld) => {
  await (await world.tFlow()).server.shutTerminal();
});

/** Its session goes on: what the agent says now is in it. */
Then('the agent of {string} is still at work', async (world: TFlowWorld, title: string) => {
  const { api, agents } = await world.tFlow();
  const id = world.work.called(title);
  expect(await api.work(id)).toMatchObject({ state: 'working' });
  await agents.of(await api.work(id)).says('The export is in.');
  expect(JSON.stringify(await api.session(id))).toContain('The export is in.');
});
