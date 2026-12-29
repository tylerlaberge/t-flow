import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';

// What the server that runs says it took over from the one before it.

Then(
  'T-Flow says that it resumed {int} agent(s), that {int} wait(s) for the human, and that {int} gate(s) is/are open',
  async (world: TFlowWorld, resumed: number, waitingOnYou: number, gatesOpen: number) => {
    const { api } = await world.tFlow();
    expect((await api.project()).restored).toEqual({ resumed, waitingOnYou, gatesOpen });
  },
);

Then('T-Flow does not say that it took over any work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.project()).restored).toBeNull();
});
