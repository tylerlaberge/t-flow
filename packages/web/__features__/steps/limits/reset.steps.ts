import { ReachedLimits } from '@t-flow/testing/features/reached-limits';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { When } from 'quickpickle';
import { expect } from 'vitest';

/** The moment has come at which it resets. T-Flow finds that by itself, right after. */
When('that limit has reset', async (world: TFlowWorld) => {
  const { resetsAt } = world.its(ReachedLimits);
  await expect.poll(() => Date.now(), { timeout: 10_000 }).toBeGreaterThan(resetsAt);
});
