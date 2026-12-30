import type { Project } from '@t-flow/testing/api/types';
import { FlowsFileBefore } from '@t-flow/testing/features/flows-file-before';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { filledIn } from './filled-in.js';

// T-Flow as it runs, and what it says of itself.

Given('T-Flow runs', async (world: TFlowWorld) => {
  expect((await world.tFlow()).server.running).toBe(true);
});

Given('the human has flows in their flows file', async (world: TFlowWorld) => {
  const flows = world.its(FlowsFileBefore);
  await flows.note();
  expect(flows.said).toContain('flows:');
});

Given('the repository has no remote', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  await project.git('remote', 'remove', 'origin');
  expect(await project.git('remote')).toBe('');
});

Then('the last lines that T-Flow printed are:', async (world: TFlowWorld, table: DataTable) => {
  const { server } = await world.tFlow();
  const lines = await Promise.all(table.raw().map(([line = '']) => filledIn(world, line)));
  expect(server.output.trim().split('\n').slice(-lines.length)).toEqual(lines);
});

Then(
  'T-Flow says that it is well, and of version {string}',
  async (world: TFlowWorld, version: string) => {
    const { api } = await world.tFlow();
    expect(await api.health()).toEqual({ status: 'ok', version });
  },
);

/** The server's program itself, which the scenario started. */
Then('the server has ended', async (world: TFlowWorld) => {
  const { server } = await world.repository();
  await expect.poll(() => server.running).toBe(false);
});

// What it says of the repository, the agents and the work

const saysOfItself = async (world: TFlowWorld): Promise<Project> =>
  (await world.tFlow()).api.project();

/** By the words that T-Flow itself has for each. */
Then('T-Flow says of itself, among other things:', async (world: TFlowWorld, table: DataTable) => {
  expect(await saysOfItself(world)).toMatchObject(table.rowsHash());
});

Then('T-Flow says which folder the repository is in', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect((await saysOfItself(world)).directory).toBe(project.directory);
});

Then(
  'T-Flow says that {int} pieces of work wait for the human',
  async (world: TFlowWorld, count: number) => {
    expect((await saysOfItself(world)).needsYou).toBe(count);
  },
);

Then('T-Flow says that no tokens and no dollars were used today', async (world: TFlowWorld) => {
  expect((await saysOfItself(world)).usageToday).toMatchObject({
    inputTokens: 0,
    outputTokens: 0,
    costUsd: 0,
  });
});

/** When T-Flow said that it was started, the first time that it was asked. */
class SaidAtFirst {
  startedAt = '';
}

Given('T-Flow has said when it was started', async (world: TFlowWorld) => {
  const { startedAt } = await saysOfItself(world);
  expect(Date.parse(startedAt)).not.toBeNaN();
  world.its(SaidAtFirst).startedAt = startedAt;
});

Then('T-Flow says that it was started at that moment', async (world: TFlowWorld) => {
  expect((await saysOfItself(world)).startedAt).toBe(world.its(SaidAtFirst).startedAt);
});

Then('T-Flow says that it was started later than that', async (world: TFlowWorld) => {
  const { startedAt } = await saysOfItself(world);
  expect(Date.parse(startedAt)).toBeGreaterThan(Date.parse(world.its(SaidAtFirst).startedAt));
});

Then('{string} is the only repository on the board', async (world: TFlowWorld, id: string) => {
  const { api } = await world.tFlow();
  expect((await api.repositories()).map((repository) => repository.id)).toEqual([id]);
});
