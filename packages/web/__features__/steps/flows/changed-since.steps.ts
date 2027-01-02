import { SketchedFlows } from '@t-flow/testing/features/sketched-flows';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given } from 'quickpickle';
import { expect } from 'vitest';

// What became of a flow in the flows file after work was started with it.

/** What T-Flow calls its flows now. */
async function namesOfFlows(world: TFlowWorld): Promise<string[]> {
  const { api } = await world.tFlow();
  return (await api.flows()).flows.map(({ name }) => name);
}

/** T-Flow has read it since: it has a flow by the new name, and none by the old. */
Given(
  'the human gave the flow {string} the name {string} in the flows file',
  async (world: TFlowWorld, before: string, name: string) => {
    await world.its(SketchedFlows).change(before, 'name', name);
    await expect.poll(() => namesOfFlows(world)).toContain(name);
    expect(await namesOfFlows(world)).not.toContain(before);
  },
);

Given(
  'the human deleted the flows file, and T-Flow has no flows any more',
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    await project.deleteFlows();
    await expect.poll(() => namesOfFlows(world)).toEqual([]);
  },
);
