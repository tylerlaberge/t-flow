import { existsSync } from 'node:fs';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { BoardByItself, SWITCHYARD } from './board-by-itself.js';
import { inWords } from './on-the-disk.js';

// The board by itself, with no server around it, and the repositories on its disk. A repository is named
// by the folder that T-Flow was opened in, though it may have been moved since. A slash between two words
// offers a choice in a step, unless there is a backslash before it.

const its = (world: TFlowWorld) => world.its(BoardByItself);

// The disk

Given('a new repository in {string}', (world: TFlowWorld, folder: string) =>
  its(world).makeRepository(folder),
);

Given('a new repository in {string}, with no remote', (world: TFlowWorld, folder: string) =>
  its(world).makeRepository(folder, null),
);

Given(
  'a new repository in {string}, with the remote {string}',
  (world: TFlowWorld, folder: string, remote: string) => its(world).makeRepository(folder, remote),
);

Given('the folder {string} is/was deleted', (world: TFlowWorld, folder: string) =>
  its(world).delete(folder),
);

Given(
  'the folder {string} is/was moved to {string}',
  (world: TFlowWorld, from: string, to: string) => its(world).move(from, to),
);

Given(
  'the folder {string} was moved to {string}, and nothing was left in its place',
  (world: TFlowWorld, from: string, to: string) => its(world).move(from, to),
);

Given(
  'the folder {string} was moved to {string}, and a link to it was left in its place',
  async (world: TFlowWorld, from: string, to: string) => {
    await its(world).move(from, to);
    await its(world).link(from, to);
  },
);

Given(
  'a link to {string} was put in the place of {string}',
  (world: TFlowWorld, target: string, place: string) => its(world).link(place, target),
);

Given(
  'the folder {string} was copied to {string}, with all that is in it',
  (world: TFlowWorld, from: string, to: string) => its(world).copy(from, to),
);

Given('the disk is one of any kind', () => undefined);

/** Most Macs have such a disk. Where there is none, nothing can be said of it, and the scenario is skipped. */
Given(
  'the disk is one that takes two names for one if only the case of their letters differs',
  async (world: TFlowWorld) => {
    world.context.skip(!(await its(world).ignoresCase()), 'This disk tells the two apart.');
  },
);

Given(
  'the remote of the repository in {string} is/was taken away',
  async (world: TFlowWorld, folder: string) => {
    await its(world).git(folder, 'remote', 'remove', 'origin');
  },
);

Given(
  'the repository in {string} got the remote of the others',
  async (world: TFlowWorld, folder: string) => {
    await its(world).git(folder, 'remote', 'add', 'origin', SWITCHYARD);
  },
);

// The board

Given('a repository in {string} that the human trusts', (world: TFlowWorld, folder: string) =>
  its(world).trusted(folder),
);

Given(
  'a repository in {string} that the human trusts, with no remote',
  (world: TFlowWorld, folder: string) => its(world).trusted(folder, null),
);

/** Each gets as much work as it says, with a worktree for each. */
Given(
  'these repositories that the human trusts, with work that is not finished:',
  async (world: TFlowWorld, table: DataTable) => {
    for (const [folder = '', pieces = ''] of table.rows()) {
      await its(world).trusted(folder);
      for (let nth = 1; nth <= Number(pieces); nth += 1) {
        await its(world).addWork(folder, `Work ${nth} of ${folder}`);
      }
    }
  },
);

Given(
  'work {string} of the repository in {string}, with a worktree of its own',
  async (world: TFlowWorld, title: string, folder: string) => {
    await its(world).addWork(folder, title);
  },
);

/** As a server does of itself, every few seconds. */
Given('T-Flow looks/looked again how each repository stands', (world: TFlowWorld) =>
  its(world).lookAgain(),
);

/** As a server does of itself: a name and a remote may have changed since it was opened there. */
Given(
  'T-Flow reads/read again what each repository is called, and which remote it has',
  async (world: TFlowWorld) => {
    await (await its(world).board()).repositories.readNames();
  },
);

Given('T-Flow was opened in {string}', async (world: TFlowWorld, folder: string) => {
  await its(world).open(folder);
});

When('T-Flow is opened in {string}', (world: TFlowWorld, folder: string) =>
  its(world).tries(() => its(world).open(folder)),
);

Given('the server stopped', (world: TFlowWorld) => its(world).serverStops());

/** It looks how each repository stands before it does anything. */
When('the next server takes the board over', async (world: TFlowWorld) => {
  await its(world).board();
});

When('the human trusts the repository in {string}', (world: TFlowWorld, folder: string) =>
  its(world).tries(async () =>
    (await its(world).board()).answers.trust(its(world).openedIn(folder)),
  ),
);

When(
  'the human says/said that the repository in {string} is {string} of the board',
  (world: TFlowWorld, folder: string, id: string) =>
    its(world).tries(async () =>
      (await its(world).board()).answers.trustAs(its(world).openedIn(folder), id),
    ),
);

/**
 * Every repository, in the order in which it came to the board: its id, its folder, and whether agents may
 * run in it. What is kept in the database is the same.
 */
Then(
  'the board has these repositories, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const { repositories, database } = await its(world).board();
    const said = await Promise.all(
      repositories.shown.map(async ({ id, directory, standing }) => ({
        id,
        folder: await its(world).nameOf(directory),
        'how it stands': inWords(standing),
      })),
    );
    expect(said).toEqual(table.hashes());
    const kept = database.all('SELECT id, directory FROM repositories ORDER BY seq');
    expect(kept).toEqual(repositories.shown.map(({ id, directory }) => ({ id, directory })));
  },
);

/** The one that T-Flow would name when it asks. */
async function mayBe(world: TFlowWorld, folder: string) {
  const { offers } = await its(world).board();
  return offers.knownAs(its(world).openedIn(folder));
}

Then(
  'the repository in {string} may be {string} of the board',
  async (world: TFlowWorld, folder: string, id: string) => {
    expect((await mayBe(world, folder))?.id).toBe(id);
  },
);

Then(
  'the repository in {string} may be none of the board',
  async (world: TFlowWorld, folder: string) => {
    expect(await mayBe(world, folder)).toBeNull();
  },
);

/** All that T-Flow says of the one that it may be. */
Then(
  'the repository in {string} may be this one of the board:',
  async (world: TFlowWorld, folder: string, table: DataTable) => {
    const known = await mayBe(world, folder);
    expect({
      'its id': known?.id,
      'its name': known?.name,
      'the folder it was in': await its(world).nameOf(known?.directory ?? ''),
      'its unfinished work': `${known?.unfinished}`,
    }).toEqual(table.rowsHash());
  },
);

/** Whole, and to the letter. A folder in curly brackets stands for its whole path. */
Then('T-Flow refuses that, and says {string}', async (world: TFlowWorld, words: string) => {
  expect(its(world).refusal.message).toBe(await its(world).withPaths(words));
});

/** Its first line. What follows says more of it, and what to do. */
Then('T-Flow refuses that, and says first of all {string}', (world: TFlowWorld, words: string) => {
  const [first] = its(world).refusal.message.split('\n');
  expect(first).toBe(words);
});

Then(
  'T-Flow has left no mark in the repository in {string}',
  async (world: TFlowWorld, folder: string) => {
    expect(existsSync(await its(world).path(`${folder}/.git/t-flow/mark`))).toBe(false);
  },
);

Then(
  'the human trusts {string} of the board, and no other',
  async (world: TFlowWorld, id: string) => {
    const trusted = (await its(world).board()).rows('trust').map(({ repository }) => repository);
    expect(trusted).toEqual([id]);
  },
);

// What a server is to do about it, as the repositories come and go

/** It begins its agents again, and tells those what they have yet to hear. */
Then(
  'the last thing that a server is to do is to take up the work of {string}',
  async (world: TFlowWorld, id: string) => {
    expect((await its(world).board()).told.at(-1)).toBe(`up: ${id}`);
  },
);

Then('a server was never to let go of any agents', async (world: TFlowWorld) => {
  const { told } = await its(world).board();
  expect(told.filter((one) => one.startsWith('gone'))).toEqual([]);
});
