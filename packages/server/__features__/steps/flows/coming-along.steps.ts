import { flowIsFor } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { HumansFlows } from './humans-flows.js';

// The flows of one repository come along to the human's own file: that file by itself, with no server.

/** A name with its \uXXXX read as the characters that they stand for. */
const read = (name: string) =>
  name.replace(/\\u([0-9A-F]{4})/g, (_, code: string) => String.fromCharCode(parseInt(code, 16)));

/** Which of the human's flows are for a repository, by their names. */
const flowsFor = (world: TFlowWorld, repository: string) =>
  world
    .its(HumansFlows)
    .flows.filter((flow) => flowIsFor(flow, repository))
    .map((flow) => flow.name);

Given(
  "the human's flows file has the flow {string} alone, which is for every repository",
  async (world: TFlowWorld, name: string) => {
    const flows = world.its(HumansFlows);
    await flows.hasOnly(name);
    expect(flows.flows).toMatchObject([{ name, repositories: null }]);
  },
);

Given(
  'the repository {string} has the flow {string} for itself, with the id {string}',
  (world: TFlowWorld, repository: string, name: string, id: string) => {
    world.its(HumansFlows).repositoryHas(repository, { [id]: name });
  },
);

Given(
  'the repository {string} has the flows {string}, with the id {string}, and {string} for itself',
  (world: TFlowWorld, repository: string, one: string, id: string, two: string) => {
    world.its(HumansFlows).repositoryHas(repository, { [id]: one, [two.toLowerCase()]: two });
  },
);

Given(
  'a repository that is called {string}, with the flow {string} for itself',
  (world: TFlowWorld, repository: string, name: string) => {
    world.its(HumansFlows).repositoryHas(read(repository), { 'its-own': name });
  },
);

Given(
  'a repository whose name has {int} characters, with the flow {string} for itself',
  (world: TFlowWorld, count: number, name: string) => {
    const repository = 'a long name '.repeat(count).slice(0, count);
    world.its(HumansFlows).repositoryHas(repository, { 'its-own': name });
  },
);

Given("nothing can be written where the human's flows file is", async (world: TFlowWorld) => {
  await world.its(HumansFlows).cannotBeWritten();
});

When('its flows come along', (world: TFlowWorld) => {
  world.its(HumansFlows).comeAlong();
});

/** It is the only one that is reported. */
Then(
  '{string} is reported as added, for that repository alone',
  (world: TFlowWorld, name: string) => {
    expect(world.its(HumansFlows).reported).toEqual([{ name, isForItAlone: true }]);
  },
);

Then(
  'these are reported as not added, each since it may not be written there:',
  (world: TFlowWorld, table: DataTable) => {
    expect(world.its(HumansFlows).reported).toEqual(
      table.raw().map(([name]) => ({ name, why: expect.stringContaining('EACCES') })),
    );
  },
);

Then(
  "the human's flows file has these flows, in this order:",
  (world: TFlowWorld, table: DataTable) => {
    const flows = world.its(HumansFlows).flows.map((flow) => ({
      id: flow.id,
      'only for': flow.repositories?.join(', ') ?? '',
    }));
    expect(flows).toEqual(table.hashes());
  },
);

Then(
  '{string} is for that repository, and not for {string}',
  (world: TFlowWorld, name: string, other: string) => {
    expect(flowsFor(world, world.its(HumansFlows).nameOfRepository)).toContain(name);
    expect(flowsFor(world, other)).not.toContain(name);
  },
);

/** For the repository that the flows are from, and for quietloop/switchyard. */
Then('{string} is for both', (world: TFlowWorld, name: string) => {
  expect(flowsFor(world, world.its(HumansFlows).nameOfRepository)).toContain(name);
  expect(flowsFor(world, 'quietloop/switchyard')).toContain(name);
});

Then("the human's flows file says what it said", async (world: TFlowWorld) => {
  expect(await world.its(HumansFlows).saysWhatItSaid()).toBe(true);
});
