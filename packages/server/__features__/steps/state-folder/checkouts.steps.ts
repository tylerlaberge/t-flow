import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Commands } from '../starting/commands.js';
import { There } from '../starting/there.js';
import { Checkouts } from './checkouts.js';

// Two folders with the same repository: another worktree of it, or a copy of all that is in it.

When(
  'the human types {string} in another worktree of the repository',
  async (world: TFlowWorld, line: string) => {
    const checkouts = world.its(Checkouts);
    await checkouts.type(line, await checkouts.beside());
  },
);

Then('this is all the work on the board there:', async (world: TFlowWorld, table: DataTable) => {
  const all = await world.its(There).tFlow.api.listWork();
  expect(all.map(({ title, state }) => ({ work: title, state }))).toEqual(table.hashes());
});

Given(
  'the human copied the folder of the repository while T-Flow ran, opened T-Flow in the copy and trusts that too',
  async (world: TFlowWorld) => {
    const { project, api, server } = await world.tFlow();
    expect(server.running).toBe(true);
    await world.its(Commands).type('t-flow start --no-open', await project.copy());
    await api.in('copy').trust();
  },
);

Then(
  'the board has these repositories, and this work of each:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api, project } = await world.tFlow();
    const [repositories, all] = [await api.repositories(), await api.listWork()];
    const said = repositories.map(({ id, directory }) => ({
      repository: id,
      'its folder': directory.replace(project.outside('.'), '').replace('/', ''),
      'its work': all
        .filter((work) => work.repository === id)
        .map(({ title }) => title)
        .join(', '),
    }));
    expect(said).toEqual(table.hashes());
  },
);
