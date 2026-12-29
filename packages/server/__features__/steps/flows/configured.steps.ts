import type { Flow } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// Which flows T-Flow has, and what it makes of the flows file, as it says when it is asked anew.

async function flowsNow(world: TFlowWorld) {
  const { api } = await world.tFlow();
  return api.flows();
}

async function flowCalled(world: TFlowWorld, name: string): Promise<Flow> {
  const flow = (await flowsNow(world)).flows.find((one) => one.name === name);
  if (!flow) throw new Error(`T-Flow has no flow "${name}".`);
  return flow;
}

/** The columns that a table has, out of all that can be said. A cell is empty where there is nothing. */
function asIn(table: DataTable, said: Record<string, string | null>): Record<string, string> {
  const [columns = []] = table.raw();
  return Object.fromEntries(
    columns.map((column) => {
      if (!(column in said)) throw new Error(`A table cannot have the column "${column}" here.`);
      return [column, said[column] ?? ''];
    }),
  );
}

/** Every flow there is. A column that is not in the table is not looked at. */
Then('T-Flow has these flows, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { flows } = await flowsNow(world);
  expect(
    flows.map((flow) =>
      asIn(table, {
        id: flow.id,
        flow: flow.name,
        input: flow.input,
        default: flow.default ? 'yes' : null,
        'only for': flow.repositories?.join(', ') ?? null,
        stages: flow.stages.map((stage) => stage.name).join(', '),
      }),
    ),
  ).toEqual(table.hashes());
});

/** Every step of the flow, with its stage. */
Then(
  'the flow {string} has these steps, in this order:',
  async (world: TFlowWorld, name: string, table: DataTable) => {
    const { stages } = await flowCalled(world, name);
    const steps = stages.flatMap((stage) => stage.steps.map((step) => ({ stage, step })));
    expect(
      steps.map(({ stage, step }) =>
        asIn(table, {
          stage: stage.name,
          'id of the stage': stage.id,
          step: step.name,
          'id of the step': step.id,
          by: step.by,
          guidance: step.guidance,
          'changes return to': step.changesReturnTo ?? 'nowhere',
        }),
      ),
    ).toEqual(table.hashes());
  },
);

Then('the default flow is {string}, and no other is', async (world: TFlowWorld, name: string) => {
  const { flows } = await flowsNow(world);
  expect(flows.filter((flow) => flow.default).map((flow) => flow.name)).toEqual([name]);
});

Then(
  'T-Flow says that the flows are in {string}, and that nothing is wrong with the file',
  async (world: TFlowWorld, file: string) => {
    expect(await flowsNow(world)).toMatchObject({ file, problem: null });
  },
);

Then('there are no flows, and nothing is wrong with that', async (world: TFlowWorld) => {
  const { flows, problem } = await flowsNow(world);
  expect({ flows, problem }).toEqual({ flows: [], problem: null });
});

Then('nothing is wrong with the flows file', async (world: TFlowWorld) => {
  expect((await flowsNow(world)).problem).toBeNull();
});

Then('T-Flow says that {string}', async (world: TFlowWorld, message: string) => {
  expect((await flowsNow(world)).problem?.message).toBe(message);
});

/** Every problem of the file, each by where it is. */
Then('the problems of the flows file are:', async (world: TFlowWorld, table: DataTable) => {
  expect((await flowsNow(world)).problem?.issues).toEqual(table.raw().flat());
});
