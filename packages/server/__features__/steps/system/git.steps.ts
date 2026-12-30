import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { type CommandResult, Commands, type RunOptions } from '../../../src/system/commands.js';
import { Git } from '../../../src/workspace/git.js';

// How T-Flow starts git: in which folder, with which words, and what it may do. Nothing is started here.

interface Started {
  line: string;
  options: RunOptions;
}

/** Runs nothing, and notes what was to be started. */
class NotedCommands extends Commands {
  readonly started: Started[] = [];

  async run(program: string, args: readonly string[], options: RunOptions): Promise<CommandResult> {
    this.started.push({ line: [program, ...args].join(' '), options });
    return { ran: true, exitCode: 0, stdout: '', stderr: '' };
  }
}

/** The git of one repository. */
class GitOfARepository {
  readonly commands = new NotedCommands();

  in(folder: string): Git {
    return new Git(this.commands, folder);
  }
}

const words = (line: string): [string, ...string[]] => {
  const [first = '', ...others] = line.split(' ');
  return [first, ...others];
};

When(
  'T-Flow asks git {string} of the repository in {string}',
  async (world: TFlowWorld, command: string, folder: string) => {
    await world
      .its(GitOfARepository)
      .in(folder)
      .attempt(...words(command));
  },
);

When(
  'T-Flow has git do {string} in the repository in {string}',
  async (world: TFlowWorld, command: string, folder: string) => {
    await world
      .its(GitOfARepository)
      .in(folder)
      .change(...words(command));
  },
);

When(
  'T-Flow has git do {string} in the repository in {string}, and lets it fetch for that',
  async (world: TFlowWorld, command: string, folder: string) => {
    await world
      .its(GitOfARepository)
      .in(folder)
      .thatFetches.change(...words(command));
  },
);

/** The words of each command, and the folder that it begins in. */
Then('it starts these commands, in this order:', (world: TFlowWorld, table: DataTable) => {
  const { started } = world.its(GitOfARepository).commands;
  expect(started.map(({ line, options }) => ({ command: line, 'begins in': options.cwd }))).toEqual(
    table.hashes(),
  );
});

/** By no protocol, and not what a partial clone lacks. git hears both by its environment. */
const FETCHES_NOTHING = { GIT_ALLOW_PROTOCOL: 'none', GIT_NO_LAZY_FETCH: '1' };

function lastEnvironment(world: TFlowWorld): object {
  const last = world.its(GitOfARepository).commands.started.at(-1);
  if (last === undefined) throw new Error('No step before this one starts git.');
  return last.options.environment ?? {};
}

Then(
  'git may use no protocol, and may not fetch what a partial clone lacks',
  (world: TFlowWorld) => {
    expect(lastEnvironment(world)).toMatchObject(FETCHES_NOTHING);
  },
);

/** Its environment is that of T-Flow, with nothing added. */
Then('nothing keeps git from fetching', (world: TFlowWorld) => {
  expect(lastEnvironment(world)).toEqual({});
});
