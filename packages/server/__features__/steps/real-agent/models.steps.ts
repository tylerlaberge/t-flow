import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { RealAgents, SLOW } from './real-agent.js';

// The models of a real account, and the one that a real agent says it runs with.

Given('the model of the settings is not {string}', async (world: TFlowWorld, model: string) => {
  world.its(RealAgents).begin();
  const { api } = await world.tFlow();
  expect((await api.models()).default).not.toBe(model);
});

When(
  'the human adds {string}, with the model {string} picked for it',
  async (world: TFlowWorld, description: string, model: string) => {
    const { api } = await world.tFlow();
    world.work.add(await api.addWork({ description, model }));
  },
);

Then('the real agent says that it runs with {string}', async (world: TFlowWorld, model: string) => {
  await expect.poll(async () => (await world.workNow()).model.running, SLOW).toBe(model);
});

Then('the human can pick the model {string}', async (world: TFlowWorld, model: string) => {
  const { api } = await world.tFlow();
  expect((await api.models()).models.map((one) => one.id)).toContain(model);
});
