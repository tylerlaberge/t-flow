import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

// What the human writes to an agent, and whether it waits to be read. What the agent has read is with the
// shared steps.

When('the human writes {string} to the agent', async (world: TFlowWorld, text: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.say(world.work.id, text));
});

Then('no message waits to be read', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.session(world.work.id)).queued).toEqual([]);
});

Then('the message {string} waits to be read', async (world: TFlowWorld, text: string) => {
  const { api } = await world.tFlow();
  expect((await api.session(world.work.id)).queued.map((message) => message.text)).toEqual([text]);
});
