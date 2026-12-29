import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { TFlowCli } from '@t-flow/testing/server/t-flow-server';
import { type DataTable, Given } from 'quickpickle';
import { expect } from 'vitest';

/** Makes a repository in a folder with these remotes and no other, and puts it on the board. */
async function putOnTheBoard(world: TFlowWorld, folder: string, remotes: string[][]) {
  const { project, api } = await world.tFlow();
  const repository = await project.another(folder);
  await repository.git('remote', 'remove', 'origin');
  for (const [name = '', address = ''] of remotes) {
    await repository.git('remote', 'add', name, address);
  }
  await new TFlowCli(repository).start('--no-open');
  expect((await api.repositories()).map(({ id }) => id)).toContain(folder);
}

Given('the repository {string} on the board, with no remote', (world: TFlowWorld, folder: string) =>
  putOnTheBoard(world, folder, []),
);

Given(
  'the repository {string} on the board, with these remotes:',
  (world: TFlowWorld, folder: string, table: DataTable) =>
    putOnTheBoard(world, folder, table.rows()),
);
