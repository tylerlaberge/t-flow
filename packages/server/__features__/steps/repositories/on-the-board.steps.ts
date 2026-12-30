import type { KnownRepository } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';
import { inWords, OnTheDisk } from './on-the-disk.js';

// Which repositories are on the board, and which one a piece of work is in.

/**
 * All that T-Flow says of each: the id that it has for it, its name, its folder, and whether agents may run
 * in it. A folder is named from the one that all repositories of the scenario are in.
 */
Then(
  'these repositories are on the board, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api } = await world.tFlow();
    const folderOf = await world.its(OnTheDisk).namer();
    const said = ({ id, name, directory, standing }: KnownRepository) => ({
      id,
      name,
      folder: folderOf(directory),
      'how it stands': inWords(standing),
    });
    expect((await api.repositories()).map(said)).toEqual(table.hashes());
  },
);

Then('the work is of the repository {string}', async (world: TFlowWorld, id: string) => {
  expect((await world.workNow()).repository).toBe(id);
});
