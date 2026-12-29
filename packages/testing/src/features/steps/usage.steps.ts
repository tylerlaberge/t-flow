import { type DataTable, Given } from 'quickpickle';
import { planUsageIn } from '../plan-usage.js';
import type { TFlowWorld } from '../t-flow-world.js';

// What is used of the limits of the Claude plan, and of what an agent has before it at once: its context.

/** A limit that the table does not have is not known. The last column is "resets at" or "resets in". */
Given(
  'Claude says/said that this much of the plan is used:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    await agents.planUses(planUsageIn(table));
  },
);

Given(
  'its agent says/said that its context holds {int} of {int} tokens',
  async (world: TFlowWorld, tokens: number, window: number) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).fillsContext({ tokens, window });
  },
);

/** As with an API key: there are no limits to count against. */
Given('Claude says/said that there is no plan', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  await agents.planUses(null);
});
