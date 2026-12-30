import { readdir } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Places } from '../starting/places.js';

// What T-Flow keeps of its own: in the home folder, and in the folder "t-flow" of a repository's git folder.

Then(
  'the folder ".git\\/t-flow" of the repository has these modes, and nothing else in it:',
  async (world: TFlowWorld, table: DataTable) => {
    const { project } = await world.repository();
    expect(await project.modesUnder('.git/t-flow')).toEqual(table.rowsHash());
  },
);

Then(
  '{string} of the repository has the file {string}, and nothing else',
  async (world: TFlowWorld, folder: string, file: string) => {
    const { project } = await world.repository();
    expect(await readdir(project.path(folder))).toEqual([file]);
  },
);

Then('the home folder has the file {string}', async (world: TFlowWorld, name: string) => {
  const { project } = await world.repository();
  expect(await project.home.exists(name)).toBe(true);
});

Then('{string} is all the work on the board', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  expect((await api.listWork()).map((work) => work.title)).toEqual([title]);
});

/** Not one of all the files and folders there lets anybody else in. */
Then('nobody but the human may use anything in the home folder', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  const modes = Object.entries(await project.home.modes());
  expect(modes.length).toBeGreaterThan(1);
  expect(modes.filter(([, mode]) => !mode.endsWith('00'))).toEqual([]);
});

/** Each has a folder of its own, named for its id. */
Then(
  'the home folder has the attached files {string} and {string}, with the mode 600, each in a folder of its own with the mode 700',
  async (world: TFlowWorld, ...names: string[]) => {
    const { api, project } = await world.tFlow();
    const modes = await project.home.modes();
    const files = await api.attachments(world.work.id);
    expect(files.map(({ name }) => name)).toEqual(names);
    expect(new Set(files.map(({ id }) => id)).size).toBe(names.length);
    for (const { id, name } of files) {
      const inFolder = Object.entries(modes).filter(([path]) => path.startsWith(`files/${id}`));
      expect(Object.fromEntries(inFolder)).toEqual({
        [`files/${id}`]: '700',
        [`files/${id}/${name}`]: '600',
      });
    }
  },
);

When(
  'T-Flow is stopped, the folder of the repository is deleted, and T-Flow is started in a folder that is in no repository',
  async (world: TFlowWorld) => {
    const { project, server } = await world.tFlow();
    await server.stop();
    await project.deleteLocalCopy();
    await server.startAndAskIn(await world.its(Places).noRepository());
  },
);
