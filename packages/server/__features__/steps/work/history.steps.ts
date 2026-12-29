import type { HistoryEvent } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// What stays on record of a piece of work: its handoffs, and its history cycle by cycle.

async function cyclesOf(world: TFlowWorld) {
  const { api } = await world.tFlow();
  return (await api.history(world.work.id)).cycles;
}

/** What an event says in the columns that a table has. A cell is empty where it says nothing. */
function asIn(table: DataTable, event: HistoryEvent): Record<string, string> {
  const told: Record<string, string | null> = { ...event };
  const [columns = []] = table.raw();
  return Object.fromEntries(columns.map((column) => [column, told[column] ?? '']));
}

Then('the history of the work lists these cycles:', async (world: TFlowWorld, table: DataTable) => {
  const cycles = await cyclesOf(world);
  expect(
    cycles.map(({ cycle, current }) => ({ cycle: `${cycle}`, current: current ? 'yes' : 'no' })),
  ).toEqual(table.hashes());
});

/** All that happened in the cycle, as far as the table has columns for it. */
Then(
  'cycle {int} of the history tells, from the newest:',
  async (world: TFlowWorld, number: number, table: DataTable) => {
    const cycle = (await cyclesOf(world)).find((one) => one.cycle === number);
    expect(cycle?.events.map((event) => asIn(table, event))).toEqual(table.hashes());
  },
);

Then('the newest entry of the history is:', async (world: TFlowWorld, table: DataTable) => {
  const [newest] = (await cyclesOf(world)).flatMap((cycle) => cycle.events);
  expect(newest && [asIn(table, newest)]).toEqual(table.hashes());
});

Then(
  'the approval in the history leads to the handoff {string}',
  async (world: TFlowWorld, title: string) => {
    const { api } = await world.tFlow();
    const events = (await cyclesOf(world)).flatMap((cycle) => cycle.events);
    const approval = events.find((event) => event.what === 'approved');
    const judged = (await api.handoffs(world.work.id)).find((one) => one.title === title);
    expect(judged).toBeDefined();
    expect(approval?.handoff).toBe(judged?.id);
  },
);

Then(
  'the handoffs of the work are, from the newest:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api } = await world.tFlow();
    const handoffs = await api.handoffs(world.work.id);
    expect(handoffs.map(({ cycle, title }) => ({ cycle: `${cycle}`, title }))).toEqual(
      table.hashes(),
    );
  },
);

Then(
  'the handoff of the step {string} was answered with a request for changes, with the note {string}',
  async (world: TFlowWorld, step: string, note: string) => {
    const { api } = await world.tFlow();
    const handoff = (await api.handoffs(world.work.id)).find((one) => one.step === step);
    expect(handoff?.decision).toEqual({ kind: 'changes-requested', note });
  },
);
