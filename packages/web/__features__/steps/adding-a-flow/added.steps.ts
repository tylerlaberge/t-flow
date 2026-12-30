import { expect } from '@playwright/test';
import { FlowsFileBefore } from '@t-flow/testing/features/flows-file-before';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { BUG_FIX } from '@t-flow/testing/flow/written-flows';
import { type DataTable, Then } from 'quickpickle';

// Where a flow is once the form has added it: on the Flows view, in the file, and to be picked for work.

Then(
  'the Flows view has these flows, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    await expect((await world.app()).flows.names).toHaveText(table.raw().flat());
  },
);

Then(
  'the Flows view says {string} of the flow {string}',
  async (world: TFlowWorld, words: string, flow: string) => {
    await expect((await world.app()).flows.flow(flow)).toContainText(words);
  },
);

Then(
  'the Flows view says that the flows file has {int} flows',
  async (world: TFlowWorld, count: number) => {
    await expect((await world.app()).flows.file).toContainText(`${count} flows`);
  },
);

Then(
  'the flows file has the flow "Bug fix" after all that it said before',
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    const before = world.its(FlowsFileBefore).said.trimEnd();
    expect(await project.readFlows()).toBe(`${before}\n\n${BUG_FIX.replace('flows:\n', '')}`);
  },
);

Then(
  'the last flow in the flows file has these steps:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api } = await world.tFlow();
    const steps = (await api.flows()).flows.at(-1)?.stages.flatMap((stage) => stage.steps);
    expect(steps?.map((step) => step.name)).toEqual(table.raw().flat());
  },
);

Then(
  'the Add work form offers the flow {string}, which takes a description',
  async (world: TFlowWorld, name: string) => {
    await expect((await world.app()).addWork.flow(name)).toContainText('takes a description');
  },
);
