import { Given } from 'quickpickle';
import type { TFlowWorld } from '../t-flow-world.js';

// What the human did at a gate before a scenario begins: it has to have worked.

Given('the human approved', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await api.approve(world.work.id);
});

Given('the human approved with the note {string}', async (world: TFlowWorld, note: string) => {
  const { api } = await world.tFlow();
  await api.approve(world.work.id, note);
});

Given(
  'the human asked for changes with the note {string}',
  async (world: TFlowWorld, note: string) => {
    const { api } = await world.tFlow();
    await api.requestChanges(world.work.id, note);
  },
);
