import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// What there is in the home folder of T-Flow, and in the folder of the repository.

Then('the home folder has no {string}', async (world: TFlowWorld, name: string) => {
  const { project } = await world.repository();
  expect(await project.home.exists(name)).toBe(false);
});

Then('the repository has no {string}', async (world: TFlowWorld, path: string) => {
  const { project } = await world.repository();
  expect(await project.exists(path)).toBe(false);
});

Then('there is no home folder', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect(await project.home.exists()).toBe(false);
});

Then(
  'there is nothing but {string} in the home folder',
  async (world: TFlowWorld, name: string) => {
    const { project } = await world.repository();
    expect(Object.keys(await project.home.modes())).toEqual(['.', name]);
  },
);

/** Neither a file that changed nor one that git does not have, those it ignores left out. */
Then('git finds nothing new in the repository', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect(await project.git('status', '--porcelain', '--untracked-files=all')).toBe('');
});

Then(
  'git finds these new files in the repository, and nothing else new:',
  async (world: TFlowWorld, table: DataTable) => {
    const { project } = await world.repository();
    const found = await project.git('status', '--porcelain', '--untracked-files=all');
    expect(found.split('\n')).toEqual(table.raw().map(([file = '']) => `?? ${file}`));
  },
);
