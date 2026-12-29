import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';
import { workIn } from './work-in-tables.js';

// All work of the board at once, and the places that its agents have.

/** Every piece of work there is, of every repository, in the order in which it was added. */
Then('all work stands like this:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  expect((await api.listWork()).map((work) => workIn(table, work))).toEqual(table.hashes());
});

/** An agent that asks, or that waits for a limit, runs too: it has its place. */
Then(
  '{int} of {int} agent(s) run(s), and {int} piece(s) of work wait(s) in the queue',
  async (world: TFlowWorld, running: number, limit: number, queued: number) => {
    const { api } = await world.tFlow();
    expect((await api.project()).agents).toEqual({ limit, running, queued });
  },
);

/** It is no longer counted among those that wait. */
Then('the work has no place in the queue', async (world: TFlowWorld) => {
  expect((await world.workNow()).queuePosition).toBeNull();
});

Then('the agent of {string} was told nothing yet', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  expect(await agents.of({ id: world.work.called(title) }).told()).toEqual([]);
});

Then(
  'the last thing the agent of {string} was told contains {string}',
  async (world: TFlowWorld, title: string, text: string) => {
    const { agents } = await world.tFlow();
    expect(await agents.of({ id: world.work.called(title) }).lastTold()).toContain(text);
  },
);
