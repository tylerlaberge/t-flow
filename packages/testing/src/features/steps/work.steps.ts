import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { AddWork, Work } from '../../api/types.js';
import type { TFlowWorld } from '../t-flow-world.js';

/** What work is called where a scenario does not care. */
const ANY_TITLE = 'Rate-limit the events API per API key';

/** Adds work, walks it to a step of its flow, and sees that it stands there as the scenario says. */
async function workAt(
  world: TFlowWorld,
  step: string,
  state: Work['state'],
  input: AddWork = { description: ANY_TITLE },
): Promise<void> {
  const { works } = await world.tFlow();
  const work = await works.addAt(step, input);
  expect(work).toMatchObject({ step, state });
  world.work.add(work);
}

async function added(world: TFlowWorld, title: string, state: Work['state']): Promise<Work> {
  const { works } = await world.tFlow();
  const work = await works.add(title);
  expect(work).toMatchObject({ title, state });
  world.work.add(work);
  return work;
}

Given('work that waits at the gate {string}', (world: TFlowWorld, gate: string) =>
  workAt(world, gate, 'waiting'),
);

Given(
  'work {string} that waits at the gate {string}',
  (world: TFlowWorld, title: string, gate: string) =>
    workAt(world, gate, 'waiting', { description: title }),
);

async function inputOnFlow(world: TFlowWorld, name: string): Promise<AddWork> {
  const { api } = await world.tFlow();
  const flow = (await api.flows()).flows.find((one) => one.name === name);
  if (!flow) throw new Error(`There is no flow "${name}".`);
  return { description: ANY_TITLE, flow: flow.id };
}

Given(
  'work on the flow {string} that waits at the gate {string}',
  async (world: TFlowWorld, name: string, gate: string) =>
    workAt(world, gate, 'waiting', await inputOnFlow(world, name)),
);

Given(
  'work on the flow {string} whose agent is on the step {string}',
  async (world: TFlowWorld, name: string, step: string) =>
    workAt(world, step, 'working', await inputOnFlow(world, name)),
);

Given('work whose agent is on the step {string}', (world: TFlowWorld, step: string) =>
  workAt(world, step, 'working'),
);

Given('an agent at work on {string}', async (world: TFlowWorld, title: string) => {
  await added(world, title, 'working');
});

Given('work {string} whose agent is paused', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  const { id } = await added(world, title, 'working');
  expect(await api.pause(id)).toMatchObject({ state: 'paused' });
});

Given('work {string} that waits in the queue', async (world: TFlowWorld, title: string) => {
  await added(world, title, 'queued');
});

Given(
  'work {string} whose agent failed with {string}',
  async (world: TFlowWorld, title: string, error: string) => {
    const { agents } = await world.tFlow();
    await agents.of(await added(world, title, 'working')).fails(error);
    expect(await world.workNow()).toMatchObject({ state: 'failed', failure: error });
  },
);

Given('the work came/comes to the gate {string}', async (world: TFlowWorld, gate: string) => {
  const { works } = await world.tFlow();
  await works.walkTo(world.work, gate);
  expect(await world.workNow()).toMatchObject({ step: gate, state: 'waiting' });
});

Given('the work came to the step {string}', async (world: TFlowWorld, step: string) => {
  const { works } = await world.tFlow();
  await works.walkTo(world.work, step);
  expect(await world.workNow()).toMatchObject({ step, state: 'working' });
});
