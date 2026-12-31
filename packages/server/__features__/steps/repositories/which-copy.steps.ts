import { stat, writeFile } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { type ChangeAbout, ChangeGuard } from '../../../src/repositories/change-guard.js';
import { BoardByItself } from './board-by-itself.js';
import { inWords as standingInWords } from './on-the-disk.js';

// The copies and the checkouts of a repository that is on a board by itself, the ids of several, and what a
// request may change in each.

const its = (world: TFlowWorld) => world.its(BoardByItself);

Given(
  'the human cloned {string} into {string}',
  async (world: TFlowWorld, from: string, to: string) => {
    await its(world).git('.', 'clone', '--quiet', from, to);
  },
);

Given(
  'the human cloned {string} into {string}, as a bare repository',
  async (world: TFlowWorld, from: string, to: string) => {
    await its(world).git('.', 'clone', '--quiet', '--bare', from, to);
  },
);

/** Each is on a branch of its own. */
Given(
  'the human has worktrees of {string} in {string}, {string}, {string} and {string}',
  async (world: TFlowWorld, repository: string, ...folders: string[]) => {
    for (const folder of folders) {
      const place = await its(world).path(folder);
      await its(world).git(repository, 'worktree', 'add', '--quiet', '-b', `b-${folder}`, place);
    }
  },
);

/** It is outside of the folder for worktrees, so that the board alone says that it is an agent's. */
Given('the worktree in {string} is that of an agent', async (world: TFlowWorld, folder: string) => {
  const { repositories, works } = await its(world).board();
  const [repository] = repositories.all;
  const { id } = await its(world).addWorkIn(repository, 'Bump Node');
  works.keepWorktree(id, await its(world).path(folder));
});

/** It is where the worktrees of agents go, and no work of the board says that it is its own. */
Given(
  'a worktree of the repository in {string} that is left over in {string}',
  async (world: TFlowWorld, repository: string, folder: string) => {
    const place = await its(world).path(folder);
    await its(world).git(repository, 'worktree', 'add', '--quiet', '-b', 'left-over', place);
  },
);

const removes = async (world: TFlowWorld, repository: string, folders: string[]) => {
  for (const folder of folders) {
    const place = await its(world).path(folder);
    await its(world).git(repository, 'worktree', 'remove', '--force', place);
  }
};

When(
  'the human has git remove the worktrees {string} and {string} of {string}',
  (world: TFlowWorld, one: string, other: string, repository: string) =>
    removes(world, repository, [one, other]),
);

When(
  'the human has git remove the worktree {string} of {string}',
  (world: TFlowWorld, folder: string, repository: string) => removes(world, repository, [folder]),
);

Given(
  'a folder {string} whose file ".git" leads to the git folder of {string}',
  async (world: TFlowWorld, folder: string, repository: string) => {
    await its(world).makeFolder(folder);
    const link = `gitdir: ${await its(world).path(`${repository}/.git`)}\n`;
    await writeFile(await its(world).path(`${folder}/.git`), link);
  },
);

When(
  'the human says {int} times at the same moment that they trust the repository in {string}',
  async (world: TFlowWorld, times: number, folder: string) => {
    const { answers } = await its(world).board();
    const repository = its(world).openedIn(folder);
    await Promise.all(Array.from({ length: times }, () => answers.trust(repository)));
  },
);

/** The checkout that T-Flow shows it by, and works in it from. "ready", "not trusted" or "not there". */
Then(
  '{string} of the board is seen from {string}, and is {string}',
  async (world: TFlowWorld, id: string, folder: string, standing: string) => {
    const { shown } = await its(world).onBoard(id);
    expect(shown.directory).toBe(await its(world).path(folder));
    expect(standingInWords(shown.standing)).toBe(standing);
  },
);

Then('agents run in no repository', async (world: TFlowWorld) => {
  expect((await its(world).board()).repositories.ready).toEqual([]);
});

Then(
  'the work of these repositories is not on hold:',
  async (world: TFlowWorld, table: DataTable) => {
    const { repositories } = await its(world).board();
    expect(repositories.notOnHold).toEqual(table.raw().flat());
  },
);

// What a server is to do about it. At its start there were no repositories, and so nothing to take up.

/** What a board by itself notes, in words. */
function inWords(noted: string): string {
  const [what, id] = noted.split(/: ?/);
  return what === 'up' ? `take up the work of ${id}` : `let go of the agents of ${id}`;
}

Then(
  'since the server started, it was to do just this:',
  async (world: TFlowWorld, table: DataTable) => {
    const [atItsStart, ...since] = (await its(world).board()).told;
    expect(atItsStart).toBe('up: ');
    expect(since.map(inWords)).toEqual(table.raw().flat());
  },
);

Then(
  'the last thing that a server is to do is to let go of the agents of {string}',
  async (world: TFlowWorld, id: string) => {
    expect((await its(world).board()).told.at(-1)).toBe(`gone: ${id}`);
  },
);

// Their ids

When(
  'T-Flow is opened in a new repository in each of these folders, one after the other:',
  async (world: TFlowWorld, table: DataTable) => {
    for (const folder of table.raw().flat()) {
      await its(world).makeRepository(folder);
      await its(world).open(folder);
    }
  },
);

const idsOf = async (world: TFlowWorld) =>
  (await its(world).board()).repositories.all.map(({ id }) => id);

/** Each is one word in an address: it holds only letters, numbers and hyphens. */
Then('they have these ids, in the same order:', async (world: TFlowWorld, table: DataTable) => {
  const ids = await idsOf(world);
  expect(ids).toEqual(table.raw().flat());
  for (const id of ids) expect(id).toMatch(/^[\p{L}\p{N}-]+$/u);
});

/** As the disk sees it, which may take two names for one. */
Then(
  "the agents of each read their files in a folder that is no other's",
  async (world: TFlowWorld) => {
    const { files } = await its(world).board();
    const ids = await idsOf(world);
    const places = await Promise.all(ids.map(async (id) => (await stat(files.openFor(id))).ino));
    expect(new Set(places).size).toBe(ids.length);
  },
);

// What a request may change

const CHANGES = new Map<string, ChangeAbout>([
  ['a piece of work', 'work'],
  ['something in the repository', 'repository'],
  ['the board, to take a piece of work off it', 'work-to-remove'],
  ['nothing in any repository', 'anywhere'],
]);

const workIn = (id: string) => `Work in ${id}`;

Given(
  'the repositories {string}, {string} and {string}, each with a piece of work',
  async (world: TFlowWorld, ready: string, fresh: string, gone: string) => {
    for (const id of [ready, gone]) await its(world).trusted(id);
    await its(world).makeRepository(fresh);
    await its(world).open(fresh);
    for (const id of [ready, fresh, gone]) await its(world).addWork(id, workIn(id));
    await its(world).delete(gone);
  },
);

/** "allowed", or "refused" with its code. The request names the work of that repository, and it. */
Then(
  'a request that changes {string} is {string} in {string}',
  async (world: TFlowWorld, what: string, said: string, repository: string) => {
    const { repositories, works } = await its(world).board();
    const about = CHANGES.get(what);
    if (about === undefined) throw new Error(`No request changes "${what}".`);
    const work = works.all().find(({ title }) => title === workIn(repository))?.id ?? repository;
    const answer = await new ChangeGuard(repositories, works)
      .check(about, { work, repository })
      .then(
        () => 'allowed',
        (error: { code?: string }) => `refused: ${error.code}`,
      );
    expect(answer).toBe(said);
  },
);
