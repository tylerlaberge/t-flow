import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';

/** The steps that a piece of work was on, on its way to the end, and its state at each. */
class WayTaken {
  steps: Pick<Work, 'step' | 'state'>[] = [];
}

/** The agent hands each of its steps over, and the human approves each of theirs. */
Given(
  'each step of the work is/was handed over or approved, to the end',
  async (world: TFlowWorld) => {
    const { works } = await world.tFlow();
    world.its(WayTaken).steps = await works.wayToDone(world.work);
    expect(await world.workNow()).toMatchObject({ state: 'done' });
  },
);

/** All of them. Work that waits is with the human, and work that is worked on is with the agent. */
Then('these were the steps of the work, in this order:', (world: TFlowWorld, table: DataTable) => {
  const doneBy = { waiting: 'the human', working: 'the agent' } as const;
  const way = world.its(WayTaken).steps.map(({ step, state }) => {
    if (state !== 'waiting' && state !== 'working')
      throw new Error(`The work was ${state} at "${step}".`);
    return { step, 'done by': doneBy[state] };
  });
  expect(way).toEqual(table.hashes());
});
