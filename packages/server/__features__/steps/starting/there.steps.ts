import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { inPlaces } from './filled-in.js';
import { Places } from './places.js';
import { There } from './there.js';

// T-Flow, started in another place than quietloop/switchyard, and what it says there.

When('T-Flow is started in quietloop\\/ledger', async (world: TFlowWorld) =>
  world.its(There).startIn(await world.its(Places).ledger()),
);

When('T-Flow is started in a folder that is in no repository', async (world: TFlowWorld) =>
  world.its(There).startIn(await world.its(Places).noRepository()),
);

Then(
  'T-Flow says there that up to {int} agents may run at once',
  async (world: TFlowWorld, limit: number) => {
    const { api } = world.its(There).tFlow;
    expect((await api.project()).agents.limit).toBe(limit);
  },
);

/** All that it has printed since it started there. */
Then('T-Flow printed there these lines, and no other:', (world: TFlowWorld, table: DataTable) => {
  const { server } = world.its(There).tFlow;
  const lines = table.raw().map(([line = '']) => inPlaces(line, server));
  expect(server.output.trim().split('\n')).toEqual(lines);
});

Then('T-Flow serves the page of the app there', async (world: TFlowWorld) => {
  const page = await world.its(There).tFlow.api.page('/');
  expect(page).toMatchObject({ status: 200, contentType: expect.stringContaining('text/html') });
  expect(page.body).toContain('<title>T-Flow</title>');
});

Then('there is no work on the board there', async (world: TFlowWorld) => {
  expect(await world.its(There).tFlow.api.listWork()).toEqual([]);
});
