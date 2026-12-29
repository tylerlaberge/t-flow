import { expect } from '@playwright/test';
import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';

// Work that was added in the app: its row, and what T-Flow has of it.

const rowOf = async (world: TFlowWorld, title: string) => (await world.app()).board.row(title);

/** The work with this title, once its row is on the board. */
async function workCalled(world: TFlowWorld, title: string): Promise<Work> {
  await expect((await rowOf(world, title)).row).toBeVisible();
  const { api } = await world.tFlow();
  const [work, ...others] = (await api.listWork()).filter((one) => one.title === title);
  if (!work || others.length > 0) throw new Error(`Not one piece of work is called "${title}".`);
  return work;
}

Then(
  'the row {string} contains the words {string}',
  async (world: TFlowWorld, title: string, words: string) => {
    await expect((await rowOf(world, title)).row).toContainText(words);
  },
);

Then(
  'the row {string} does not contain the word {string}',
  async (world: TFlowWorld, title: string, word: string) => {
    const { row } = await rowOf(world, title);
    await expect(row).toBeVisible();
    await expect(row).not.toContainText(word);
  },
);

Then(
  'the row {string} names the repository {string}',
  async (world: TFlowWorld, title: string, repository: string) => {
    await expect((await rowOf(world, title)).repository).toHaveText(repository);
  },
);

Then('the board has no row {string}', async (world: TFlowWorld, title: string) => {
  await expect((await rowOf(world, title)).row).toHaveCount(0);
});

Then(
  'the work {string} is on the board, on the branch {string}',
  async (world: TFlowWorld, title: string, branch: string) => {
    expect((await workCalled(world, title)).branch).toBe(branch);
  },
);

/** All of its files. */
Then(
  'the work {string} is on the board, with these files:',
  async (world: TFlowWorld, title: string, table: DataTable) => {
    const { api } = await world.tFlow();
    const { id, attachments } = await workCalled(world, title);
    const names = (await api.attachments(id)).map(({ name }) => name);
    expect(names).toEqual(table.raw().flat());
    expect(attachments).toBe(names.length);
  },
);

Then(
  'the agent of {string} was told {string}',
  async (world: TFlowWorld, title: string, words: string) => {
    const { agents } = await world.tFlow();
    expect(await agents.of(await workCalled(world, title)).lastTold()).toContain(words);
  },
);
