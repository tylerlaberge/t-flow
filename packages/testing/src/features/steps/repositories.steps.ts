import { Given } from 'quickpickle';
import { expect } from 'vitest';
import { Ledger } from '../ledger.js';
import type { TFlowWorld } from '../t-flow-world.js';

// The repositories on the board. Every scenario has quietloop/switchyard, where T-Flow is started. A
// slash between two words offers a choice in a step, unless there is a backslash before it.

Given('quietloop\\/ledger is on the board too', async (world: TFlowWorld) => {
  const { api } = await world.its(Ledger).onTheBoard();
  const ledger = (await api.repositories()).find(({ id }) => id === 'ledger');
  expect(ledger).toMatchObject({ name: 'quietloop/ledger', standing: 'ready' });
});

Given('quietloop\\/ledger is on the board too, and not trusted yet', async (world: TFlowWorld) => {
  const { api } = await world.its(Ledger).notTrustedYet();
  const ledger = (await api.repositories()).find(({ id }) => id === 'ledger');
  expect(ledger).toMatchObject({ name: 'quietloop/ledger', standing: 'not-trusted' });
});

Given(
  'an agent at work on {string} in quietloop\\/ledger',
  async (world: TFlowWorld, title: string) => {
    const { project, works } = await world.its(Ledger).onTheBoard();
    const work = await works.add(title);
    expect(work).toMatchObject({ title, state: 'working', repository: project.id });
    world.work.add(work);
  },
);

Given('there is a branch {string} already', async (world: TFlowWorld, branch: string) => {
  const { project } = await world.repository();
  await project.git('branch', branch);
});

Given(
  'the folder of quietloop\\/ledger was deleted, and T-Flow has seen that',
  async (world: TFlowWorld) => {
    const { project, api } = await world.its(Ledger).onTheBoard();
    await project.deleteLocalCopy();
    const standing = async () =>
      (await api.repositories()).find(({ id }) => id === project.id)?.standing;
    await expect.poll(standing, { timeout: 15_000 }).toBe('not-there');
  },
);
