import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, When } from 'quickpickle';

// What the human does at a gate. In a Given it is done and has to work. In a When it may be refused, and
// what comes of it is for the steps after it to say.

Given(
  'the human asked for changes with the note {string}',
  async (world: TFlowWorld, note: string) => {
    const { api } = await world.tFlow();
    await api.requestChanges(world.work.id, note);
  },
);

Given('the human approved with the note {string}', async (world: TFlowWorld, note: string) => {
  const { api } = await world.tFlow();
  await api.approve(world.work.id, note);
});

When(
  'the human asks for changes with the note {string}',
  async (world: TFlowWorld, note: string) => {
    const { api } = await world.tFlow();
    await world.request.send(api.requestChanges(world.work.id, note));
  },
);

When('the human asks for changes with no note', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.requestChanges(world.work.id));
});

When('the human asks for changes with a note of spaces', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.requestChanges(world.work.id, '   '));
});

When('the human approves', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.approve(world.work.id));
});

When('each step after that is handed over or approved', async (world: TFlowWorld) => {
  const { works } = await world.tFlow();
  await works.finish(world.work);
});
