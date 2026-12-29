import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ModelName } from '../../../src/models/model-name.js';

// The model that is named for a piece of work, and the one that its agent runs with.

async function add(world: TFlowWorld, title: string, model: string, flow?: string): Promise<Work> {
  const { api, works } = await world.tFlow();
  const id = (await api.flows()).flows.find(({ name }) => name === flow)?.id;
  if (flow !== undefined && id === undefined) throw new Error(`There is no flow "${flow}".`);
  const work = await works.add(title, { model, ...(id !== undefined && { flow: id }) });
  world.work.add(work);
  return work;
}

When(
  'the human adds the work {string}, with the model {string}',
  (world: TFlowWorld, title: string, model: string) => world.request.send(add(world, title, model)),
);

When(
  'the human adds the work {string} to the flow {string}, with the model {string}',
  (world: TFlowWorld, title: string, flow: string, model: string) =>
    world.request.send(add(world, title, model, flow)),
);

Given(
  'work with the model {string} that waits at the gate {string}',
  async (world: TFlowWorld, model: string, gate: string) => {
    const { works } = await world.tFlow();
    const work = await works.addAt(gate, { model });
    expect(work).toMatchObject({ step: gate, state: 'waiting', model: { asked: model } });
    world.work.add(work);
  },
);

const NAMED_BY = { you: 'the human', flow: 'its flow', settings: 'the settings' } as const;

/** All that it says: as the model was named, by whom, and the exact id of the one that runs. */
Then('the work says of its model:', async (world: TFlowWorld, table: DataTable) => {
  const { asked, askedBy, running } = (await world.workNow()).model;
  const told = {
    named: asked ?? '',
    'named by': askedBy === null ? '' : NAMED_BY[askedBy],
    'its agent runs with': running ?? '',
  };
  expect([told]).toEqual(table.hashes());
});

Then(
  'the agent of {string} runs with the model {string}',
  async (world: TFlowWorld, title: string, model: string) => {
    const { api } = await world.tFlow();
    expect((await api.work(world.work.called(title))).model.running).toBe(model);
  },
);

// The models there are

/** All of them, for whoever picks one for a piece of work. */
Then('T-Flow offers these models, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  const { models } = await api.models();
  expect(
    models.map(({ id, name, alias }) => ({ 'exact id': id, name, 'short name': alias ?? '' })),
  ).toEqual(table.hashes());
});

Then('T-Flow says that the default model is {string}', async (world: TFlowWorld, id: string) => {
  const { api } = await world.tFlow();
  expect((await api.models()).default).toBe(id);
});

/** Every flow there is. A cell is empty where the flow names none. */
Then('the flows name these models:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  const { flows } = await api.flows();
  expect(flows.map(({ name, model }) => ({ flow: name, model: model ?? '' }))).toEqual(
    table.hashes(),
  );
});

// A name by itself

/** What a scenario wrote where the name of a model goes, and what T-Flow takes it for. */
class WrittenName {
  taken: string | null = null;
}

When('{string} is written for a model', (world: TFlowWorld, written: string) => {
  const read = ModelName.safeParse(written);
  world.its(WrittenName).taken = read.success ? read.data : null;
});

Then('it names the model {string}', (world: TFlowWorld, name: string) => {
  expect(world.its(WrittenName).taken).toBe(name);
});

Then('it names no model', (world: TFlowWorld) => {
  expect(world.its(WrittenName).taken).toBeNull();
});
