import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// quietloop/ledger, which the human does not trust, beside a repository that they do.

Then('quietloop\\/ledger has no worktrees', async (world: TFlowWorld) => {
  const { project } = await world.its(Ledger).notTrustedYet();
  expect(await project.worktrees()).toEqual([]);
});

/** All the work that there is. */
Then('the board shows this work, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  const shown = (await api.listWork()).map((work) => ({
    work: work.title,
    state: work.state,
    'needs the human': work.needsYou ? 'yes' : 'no',
  }));
  expect(shown).toEqual(table.hashes());
});

Then('T-Flow says that no work waits for the human', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.project()).needsYou).toBe(0);
});

When(
  'the human approves {string}, of quietloop\\/ledger',
  async (world: TFlowWorld, title: string) => {
    const { api } = await world.tFlow();
    const work = (await api.listWork()).find((one) => one.title === title);
    if (!work) throw new Error(`There is no work "${title}" on the board.`);
    expect(work.repository).toBe('ledger');
    await world.request.send(api.approve(work.id));
  },
);
