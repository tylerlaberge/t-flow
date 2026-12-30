import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// Where a piece of work stands, as T-Flow says when it is asked anew.

Then(
  'the work is on the step {string} of the stage {string}, in cycle {int}',
  async (world: TFlowWorld, step: string, stage: string, cycle: number) => {
    expect(await world.workNow()).toMatchObject({ step, stage, cycle });
  },
);

Then('the work is in cycle {int}', async (world: TFlowWorld, cycle: number) => {
  expect(await world.workNow()).toMatchObject({ cycle });
});

Then('the work is done, in cycle {int}', async (world: TFlowWorld, cycle: number) => {
  expect(await world.workNow()).toMatchObject({ state: 'done', cycle });
});

Then(
  'the work (still )waits at the gate {string}, in cycle {int}',
  async (world: TFlowWorld, step: string, cycle: number) => {
    expect(await world.workNow()).toMatchObject({ state: 'waiting', step, cycle });
  },
);

Then('its agent is working', async (world: TFlowWorld) => {
  expect(await world.workNow()).toMatchObject({ state: 'working' });
});

Then('it needs nothing of the human', async (world: TFlowWorld) => {
  expect(await world.workNow()).toMatchObject({ needsYou: false });
});

/** Every step of the flow, in its order, and the state of each in the current cycle. */
Then('the steps of the work stand like this:', async (world: TFlowWorld, table: DataTable) => {
  const { steps } = await world.workNow();
  expect(steps.map(({ step, state }) => ({ step, state }))).toEqual(table.hashes());
});

Then(
  'the work says that it was sent back from {string} to {string}, in cycle {int}',
  async (world: TFlowWorld, from: string, to: string, inCycle: number) => {
    expect((await world.workNow()).sentBack).toEqual({ from, to, inCycle });
  },
);

Then('the work says that it was never sent back', async (world: TFlowWorld) => {
  expect((await world.workNow()).sentBack).toBeNull();
});

Then('the handoff to judge is {string}', async (world: TFlowWorld, title: string) => {
  expect((await world.workNow()).handoff?.title).toBe(title);
});
