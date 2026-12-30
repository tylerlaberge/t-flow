import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

Then(
  'the last thing its agent was told contains each of these:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    const told = await agents.of(world.work).lastTold();
    for (const [text] of table.raw()) expect(told).toContain(text);
  },
);
