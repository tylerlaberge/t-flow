import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { TFlowCli } from '@t-flow/testing/server/t-flow-server';
import { type DataTable, type DocString, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Commands } from './commands.js';
import { filledIn } from './filled-in.js';
import { Places } from './places.js';

// The command `t-flow`, as the human types it in a folder, and what it prints. A slash between two words
// offers a choice in a step, unless there is a backslash before it.

/** In the repository that every scenario has. */
When('the human types {string}', (world: TFlowWorld, line: string) =>
  world.its(Commands).type(line),
);

When('the human types {string} in quietloop\\/ledger', async (world: TFlowWorld, line: string) =>
  world.its(Commands).type(line, await world.its(Places).ledger()),
);

When('the human types {string} in quietloop\\/switchyard', (world: TFlowWorld, line: string) =>
  world.its(Commands).type(line),
);

When(
  'the human types {string} in a folder that is in no repository',
  async (world: TFlowWorld, line: string) =>
    world.its(Commands).type(line, await world.its(Places).noRepository()),
);

const typesInEmpty = async (world: TFlowWorld, line: string) =>
  world.its(Commands).type(line, await world.its(Places).empty());

When(
  'the human typed {string} in the repository "empty", which has no commit yet',
  async (world: TFlowWorld, line: string) => {
    const empty = await world.its(Places).empty();
    expect(await empty.git('rev-list', '--all', '--count')).toBe('0');
    await typesInEmpty(world, line);
  },
);

When('the human types {string} in the repository "empty"', typesInEmpty);

When(
  'the human types {string} where T_FLOW_PUPPET is {string}',
  async (world: TFlowWorld, line: string, T_FLOW_PUPPET: string) => {
    const { directory, environment, id } = (await world.repository()).project;
    const place = { directory, id, environment: { ...environment, T_FLOW_PUPPET } };
    await world.its(Commands).type(line, place);
  },
);

// What came of the command

Then('the command ends with the exit code {int}', (world: TFlowWorld, exitCode: number) => {
  expect(world.its(Commands).last.exitCode).toBe(exitCode);
});

/** It ended by itself, and never listened. */
Then(
  'the command ends with the exit code {int}, and has started no other T-Flow',
  (world: TFlowWorld, exitCode: number) => {
    expect(world.its(Commands).last).toMatchObject({ exitCode, serves: false });
  },
);

Then('the command starts T-Flow, and complains of nothing', (world: TFlowWorld) => {
  expect(world.its(Commands).last).toMatchObject({ serves: true, stderr: '' });
});

/** Every line that it prints, and what it complains of is none. */
Then(
  'the command prints these lines, and no other:',
  async (world: TFlowWorld, table: DataTable) => {
    const { stdout, stderr } = world.its(Commands).last;
    const lines = await Promise.all(table.raw().map(([line = '']) => filledIn(world, line)));
    expect({ printed: stdout.trimEnd().split('\n'), stderr }).toEqual({
      printed: lines,
      stderr: '',
    });
  },
);

/** Word for word, and nothing goes to where a command prints what it was asked for. */
Then('the command complains, and prints nothing else:', (world: TFlowWorld, words: DocString) => {
  const { stdout, stderr } = world.its(Commands).last;
  expect({ complaint: stderr.trimEnd(), stdout }).toEqual({ complaint: `${words}`, stdout: '' });
});

Then(
  'the command complains, among other lines, {string}',
  async (world: TFlowWorld, line: string) => {
    const complaint = world.its(Commands).last.stderr.split('\n');
    expect(complaint).toContain(await filledIn(world, line));
  },
);

Then(
  'the first line that the command complains with is {string}',
  async (world: TFlowWorld, line: string) => {
    const [first] = world.its(Commands).last.stderr.split('\n');
    expect(first).toBe(await filledIn(world, line));
  },
);

/** Its complaint begins like this. */
Then('the command complains with {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(Commands).last.stderr.slice(0, words.length)).toBe(words);
});

/** As the command says that asks how it stands. */
Then('T-Flow does not run', async (world: TFlowWorld) => {
  const { project } = await world.repository();
  expect(await new TFlowCli(project).run('status')).toEqual({
    exitCode: 1,
    stdout: 'T-Flow is not running here.\n',
    stderr: '',
  });
});

/** Among whatever else it prints. */
Then('the command prints the line {string}', async (world: TFlowWorld, line: string) => {
  const printed = world.its(Commands).last.stdout.split('\n');
  expect(printed).toContain(await filledIn(world, line));
});

// What the server prints that the scenario is about

/** All that the server has printed since it was first started. */
Then('T-Flow printed these lines, and no other:', async (world: TFlowWorld, table: DataTable) => {
  const { server } = await world.repository();
  const lines = await Promise.all(table.raw().map(([line = '']) => filledIn(world, line)));
  expect(server.output.trim().split('\n')).toEqual(lines);
});

Then('T-Flow printed the line {string}', async (world: TFlowWorld, line: string) => {
  const { server } = await world.repository();
  expect(server.output.split('\n')).toContain(await filledIn(world, line));
});
