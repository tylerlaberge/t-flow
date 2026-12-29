import type { Usage } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';

// What work has cost. An agent reports all of it each time, from the start of the work.

function usageIn(table: DataTable): Usage {
  const [row, ...others] = table.hashes();
  if (!row || others.length > 0) throw new Error('What work has cost is one row.');
  return {
    inputTokens: Number(row['tokens in']),
    outputTokens: Number(row['tokens out']),
    costUsd: Number(row.dollars),
  };
}

Given(
  'its agent reported/reports that the work has cost this so far:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).reports(usageIn(table));
  },
);

Then('the work says that it has cost this:', async (world: TFlowWorld, table: DataTable) => {
  expect((await world.workNow()).usage).toEqual(usageIn(table));
});

Then('all work of the day has cost this:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  expect((await api.project()).usageToday).toEqual(usageIn(table));
});
