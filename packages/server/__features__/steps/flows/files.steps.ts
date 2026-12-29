import { symlink } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AddedFlows } from './added-flows.js';

// What may stand in the place of the flows file.

Given('the flows file is a link that leads nowhere', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.deleteFlows();
  await symlink(project.outside('moved-away.yaml'), project.flowsPath);
});

When(
  'the human puts a link to itself in the place of the flows file',
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    await project.deleteFlows();
    await symlink(project.flowsPath, project.flowsPath);
  },
);

Given(
  'the flows file is a link to another file, which has the flow {string}',
  async (world: TFlowWorld, name: string) => {
    const flows = world.its(AddedFlows);
    await flows.linkTo(name);
    expect(await flows.isLink()).toBe(true);
  },
);

Given(
  'the human opened the flows file to their group for reading, and to nobody else, while T-Flow runs',
  async (world: TFlowWorld) => {
    const flows = world.its(AddedFlows);
    await flows.openTo(0o640);
    expect(await flows.mode()).toBe(0o640);
  },
);

// What adding a flow does to that.

When('a flow called {string} is added', async (world: TFlowWorld, name: string) => {
  await world.request.send(world.its(AddedFlows).add(name));
});

When(
  'two flows called {string} are added in the same moment',
  async (world: TFlowWorld, name: string) => {
    await world.request.send(world.its(AddedFlows).add(name, 2));
  },
);

Then(
  'the answer says that the flow has the id {string}, and is not the default',
  (world: TFlowWorld, id: string) => {
    expect(world.request.answer).toMatchObject([{ id, default: false }]);
  },
);

Then(
  'the flows file is still open to their group for reading, and to nobody else',
  async (world: TFlowWorld) => {
    expect(await world.its(AddedFlows).mode()).toBe(0o640);
  },
);

Then(
  'the folder of the flows file has the files that it had before, and no other',
  async (world: TFlowWorld) => {
    expect(await world.its(AddedFlows).leftNothing()).toBe(true);
  },
);

Then('the flows file is no link', async (world: TFlowWorld) => {
  expect(await world.its(AddedFlows).isLink()).toBe(false);
});

Then('that other file still says what it said', async (world: TFlowWorld) => {
  expect(await world.its(AddedFlows).elsewhereIsAsItWas()).toBe(true);
});
