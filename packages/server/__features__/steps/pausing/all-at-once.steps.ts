import { ApiRefusal } from '@t-flow/testing/api/api-client';
import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { workIn } from '../queue/work-in-tables.js';

/** One press that pauses or resumes every agent there is, and what T-Flow answers to it. */
class AllAtOnce {
  /** All work as it stood right before. */
  before: Work[] = [];
  /** The work that T-Flow says it paused or resumed. */
  answer: Work[] = [];

  constructor(private readonly world: TFlowWorld) {}

  async pause(): Promise<void> {
    const { api } = await this.world.tFlow();
    this.before = await api.listWork();
    this.answer = await api.pauseAll();
  }

  async resume(): Promise<void> {
    const { api } = await this.world.tFlow();
    this.before = await api.listWork();
    this.answer = await api.resumeAll();
  }
}

When('the human pauses all agents', (world: TFlowWorld) => world.its(AllAtOnce).pause());

When('the human resumes all agents', (world: TFlowWorld) => world.its(AllAtOnce).resume());

/** All that the answer has, as the work stands from then on. */
Then('T-Flow answers with this work, in this order:', (world: TFlowWorld, table: DataTable) => {
  const { answer } = world.its(AllAtOnce);
  expect(answer.map((work) => workIn(table, work))).toEqual(table.hashes());
});

Then('T-Flow answers with no work', (world: TFlowWorld) => {
  expect(world.its(AllAtOnce).answer).toEqual([]);
});

/** In everything that T-Flow says of it. */
Then('all work is just as it was before', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { before } = world.its(AllAtOnce);
  expect(before).not.toEqual([]);
  expect(await api.listWork()).toEqual(before);
});

/** An agent acts only in its turn, and one that was stopped has none. */
Then('no agent does anything any more', async (world: TFlowWorld) => {
  const { api, agents } = await world.tFlow();
  const all = await api.listWork();
  expect(all).not.toEqual([]);
  for (const work of all) {
    const acting = agents.of(work).says('Still at it.');
    await expect(acting).rejects.toThrow(ApiRefusal);
    await expect(acting).rejects.toMatchObject({ code: 'not_working' });
  }
});
