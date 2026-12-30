import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Question } from './question.js';

// What the human is told of a repository when they are asked whether they trust it.

const toldOf = (world: TFlowWorld) => world.its(Question).brings;

When('the human is asked whether they trust the repository', (world: TFlowWorld) =>
  world.its(Question).open(),
);

Given(
  'the human was asked whether they trust the repository, and was told of no hook',
  async (world: TFlowWorld) => {
    await world.its(Question).open();
    expect(toldOf(world).hooks).toEqual([]);
  },
);

Then(
  'they are told of no hook, no MCP server, no other setting, and no file that could not be read',
  (world: TFlowWorld) => {
    expect(toldOf(world)).toMatchObject({
      hooks: [],
      mcpServers: [],
      otherSettings: [],
      unreadable: [],
    });
  },
);

Then('they are told of these hooks, and no other:', (world: TFlowWorld, table: DataTable) => {
  expect(toldOf(world).hooks).toEqual(table.hashes());
});

Then('they are told of these MCP servers, and no other:', (world: TFlowWorld, table: DataTable) => {
  expect(toldOf(world).mcpServers).toEqual(table.hashes());
});

Then(
  'the MCP servers that they are told of are, by name, {string}, {string} and {string}',
  (world: TFlowWorld, ...names: string[]) => {
    const told = toldOf(world).mcpServers.map((server) => server.name);
    expect(told.sort()).toEqual(names);
  },
);

Then(
  'they are told that {string} sets {string} and {string} too, and nothing else',
  (world: TFlowWorld, file: string, ...names: string[]) => {
    const { hooks, mcpServers, otherSettings, unreadable } = toldOf(world);
    expect(otherSettings).toEqual([{ file, names }]);
    expect({ hooks, mcpServers, unreadable }).toEqual({
      hooks: [],
      mcpServers: [],
      unreadable: [],
    });
  },
);

/** It is the only one that could not be read, and is named once. */
Then(
  'they are told that {string} could not be read, since {string}',
  (world: TFlowWorld, file: string, why: string) => {
    expect(toldOf(world).unreadable).toEqual([{ file, why }]);
  },
);

// Where agents will work

Then(
  'they are told that agents work outside of the repository, in the folder for worktrees that the settings name',
  async (world: TFlowWorld) => {
    const { project } = await world.repository();
    expect(project.worktreesDirectory.startsWith(project.directory)).toBe(false);
    expect(toldOf(world).worktreesOutside).toBe(project.worktreesDirectory);
  },
);

Then(
  'they are told that agents work in {string} of the folder that the link leads to',
  async (world: TFlowWorld, folder: string) => {
    const { project } = await world.repository();
    expect(toldOf(world).worktreesOutside).toBe(project.outside(`elsewhere/${folder}`));
  },
);

Then('they are not told where agents work', (world: TFlowWorld) => {
  expect(toldOf(world).worktreesOutside).toBeNull();
});
