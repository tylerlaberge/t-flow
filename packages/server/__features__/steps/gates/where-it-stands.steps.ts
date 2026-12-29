import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';

// What T-Flow says of work at a gate, at the end of its flow, and of the agents that run.

Then(
  'the work waits for the human at the gate {string} of the stage {string}',
  async (world: TFlowWorld, step: string, stage: string) => {
    const work = await world.workNow();
    expect(work).toMatchObject({ state: 'waiting', needsYou: true, step, stage });
  },
);

Then('the work is on no step and no stage any more', async (world: TFlowWorld) => {
  expect(await world.workNow()).toMatchObject({ step: null, stage: null });
});

Then(
  'the work says that this is happening now: {string}',
  async (world: TFlowWorld, live: string) => {
    expect((await world.workNow()).live).toBe(live);
  },
);

/** Those of every repository: at work, or waiting for an answer. */
Then('{int} agent(s) run(s)', async (world: TFlowWorld, running: number) => {
  const { api } = await world.tFlow();
  expect((await api.project()).agents.running).toBe(running);
});

Then('the work has no links', async (world: TFlowWorld) => {
  expect((await world.workNow()).links).toEqual([]);
});
