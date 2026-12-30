import { execFile } from 'node:child_process';
import { chmod, lstat, mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { promisify } from 'node:util';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ChildProcessCommands } from '../../../src/system/child-process-commands.js';
import { type CommandResult, Commands } from '../../../src/system/commands.js';
import { Repository } from '../../../src/workspace/repository.js';
import { BoardByItself } from './board-by-itself.js';
import { Stopwatch } from './silent-disk.js';

// What a disk or git would not say of a repository, beside a board by itself. Whatever is closed to T-Flow is
// opened again before the scenario ends, so that it can be deleted.

const its = (world: TFlowWorld) => world.its(BoardByItself);

const opens = async (world: TFlowWorld, place: string): Promise<void> => {
  const path = await its(world).path(place);
  await chmod(path, (await lstat(path)).isDirectory() ? 0o700 : 0o600);
};

Given('{string} cannot be read for now', async (world: TFlowWorld, place: string) => {
  await chmod(await its(world).path(place), 0o000);
  await world.closing.add(() => opens(world, place));
});

When('{string} can be read again', opens);

Then('T-Flow fails with {string}', (world: TFlowWorld, message: string) => {
  expect(its(world).refusal.message).toBe(message);
});

Then('T-Flow fails with an error that names {string}', async (world: TFlowWorld, place: string) => {
  expect(its(world).refusal.message).toContain(await its(world).path(place));
});

Then('there is no repository on the board', async (world: TFlowWorld) => {
  const board = await its(world).board();
  expect(board.repositories.all).toEqual([]);
  expect(board.rows('repositories')).toEqual([]);
});

// The repository of a folder

Given('a file {string}', async (world: TFlowWorld, file: string) => {
  await writeFile(await its(world).path(file), '');
});

/** The repository that git finds, none, or the error that it comes to. */
async function comesOf(looking: Promise<unknown>): Promise<unknown> {
  return looking.catch((error: unknown) => error);
}

/** An outcome as a table has it: "none", or `an error with "Permission denied"`. */
function expectOutcome(came: unknown, said: string): void {
  const [, words] = /^an error with "(.+)"$/.exec(said) ?? [];
  if (words !== undefined) {
    expect(came).toMatchObject({ message: expect.stringContaining(words) });
  } else {
    expect([said, came]).toEqual(['none', null]);
  }
}

Then(
  'this comes of it when T-Flow asks which repository a folder is in:',
  async (world: TFlowWorld, table: DataTable) => {
    const commands = new ChildProcessCommands();
    for (const [folder = '', said = ''] of table.rows()) {
      const place = await its(world).path(folder);
      expectOutcome(await comesOf(Repository.find(commands, place)), said);
    }
  },
);

// What git says, with a git that says just that

/** Answers each command by its last argument, and fails at any other. */
class ScriptedGit extends Commands {
  constructor(
    private readonly answers: Record<string, string>,
    private readonly failure = '',
  ) {
    super();
  }

  override async run(_program: string, args: readonly string[]): Promise<CommandResult> {
    const stdout = this.answers[args.at(-1) ?? ''];
    const exitCode = stdout === undefined ? 128 : 0;
    return { ran: true, exitCode, stdout: stdout ?? '', stderr: this.failure };
  }
}

/** What T-Flow made of what git said: a repository, none, or the error that it came to. */
class MadeOfIt {
  came: unknown = undefined;
}

When(
  'git fails with {string}, as T-Flow asks it which repository a folder is in',
  async (world: TFlowWorld, words: string) => {
    const git = new ScriptedGit({}, words);
    world.its(MadeOfIt).came = await comesOf(Repository.find(git, '/folder'));
  },
);

Then('no repository comes of it', (world: TFlowWorld) => {
  expect(world.its(MadeOfIt).came).toBeNull();
});

Then('an error with {string} comes of it', (world: TFlowWorld, words: string) => {
  expect(world.its(MadeOfIt).came).toBeInstanceOf(Error);
  expect(world.its(MadeOfIt).came).toMatchObject({ message: expect.stringContaining(words) });
});

async function saysOfItsGitFolder(world: TFlowWorld, said: string): Promise<void> {
  const git = new ScriptedGit({ '--show-toplevel': '/repo\n', '--git-common-dir': said });
  world.its(MadeOfIt).came = await comesOf(Repository.open(git, '/repo/src'));
}

When(
  'git says that the git folder of a repository is {string}',
  (world: TFlowWorld, folder: string) => saysOfItsGitFolder(world, `${folder}\n`),
);

When(
  'git says {string} and then {string}, where it is asked for the git folder of a repository',
  (world: TFlowWorld, one: string, other: string) =>
    saysOfItsGitFolder(world, `${one}\n${other}\n`),
);

Then('T-Flow takes it to be in {string}', (world: TFlowWorld, folder: string) => {
  expect(world.its(MadeOfIt).came).toMatchObject({ gitFolder: folder });
});

Then('T-Flow does not go on, and says {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(MadeOfIt).came).toMatchObject({ message: words });
});

// What only looks like a file

/** Whoever reads it waits until somebody writes to it, which here is for ever. */
Given(
  'a pipe in the place of {string}, which nobody writes to',
  async (world: TFlowWorld, file: string) => {
    const place = await its(world).path(file);
    await mkdir(dirname(place), { recursive: true });
    await promisify(execFile)('mkfifo', [place]);
  },
);

When(
  'T-Flow is opened in {string}, and looks again how each repository stands',
  (world: TFlowWorld, folder: string) =>
    world.its(Stopwatch).times(async () => {
      await its(world).open(folder);
      await its(world).lookAgain();
    }),
);

Then('that took less than {int} seconds', (world: TFlowWorld, seconds: number) => {
  expect(world.its(Stopwatch).seconds).toBeLessThan(seconds);
});

Then(
  '{string} is a file now, with the lines {string} and {string}',
  async (world: TFlowWorld, file: string, one: string, other: string) => {
    expect((await lstat(await its(world).path(file))).isFile()).toBe(true);
    expect(await its(world).read(file)).toBe(`${one}\n${other}\n`);
  },
);
