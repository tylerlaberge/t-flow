import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { RepositoryOnBoard } from '../../../src/repositories/repository-on-board.js';
import { BoardByItself } from '../repositories/board-by-itself.js';

// Several answers and openings that come at the same moment, on a board by itself, and answers that cannot
// be kept.

const its = (world: TFlowWorld) => world.its(BoardByItself);

/** What came of all that was asked at the same moment. Each gives the repository that it found or made. */
class AtOnce {
  private came: PromiseSettledResult<RepositoryOnBoard>[] = [];

  constructor(private readonly world: TFlowWorld) {}

  async ask(asked: string[]): Promise<void> {
    const board = await its(this.world).board();
    // All is looked up before any is asked, so that nothing waits between one and the next.
    const all = await Promise.all(asked.map((one) => this.read(one)));
    this.came = await Promise.allSettled(all.map((ask) => ask(board.answers)));
  }

  get results(): PromiseSettledResult<RepositoryOnBoard>[] {
    if (this.came.length === 0) throw new Error('No step before this one asks several at once.');
    return this.came;
  }

  private async read(asked: string) {
    type Answers = Awaited<ReturnType<BoardByItself['board']>>['answers'];
    const [, copy, as] = /^the human says that "(.+)" is "(.+)" of the board$/.exec(asked) ?? [];
    if (copy && as) {
      const repository = its(this.world).openedIn(copy);
      return (answers: Answers) => answers.trustAs(repository, as);
    }
    const [, another] = /^the human trusts "(.+)" as another repository$/.exec(asked) ?? [];
    if (another) {
      const repository = its(this.world).openedIn(another);
      return (answers: Answers) => answers.trust(repository);
    }
    const [, folder] = /^T-Flow is opened in "(.+)"$/.exec(asked) ?? [];
    if (!folder) throw new Error(`This cannot be asked: ${asked}`);
    const board = await its(this.world).board();
    const path = await its(this.world).path(folder);
    return async () => (await board.open(path)).repository;
  }
}

When(
  'the human says of both {string} and {string} at the same moment that they are {string} of the board',
  (world: TFlowWorld, one: string, other: string, id: string) =>
    world
      .its(AtOnce)
      .ask([one, other].map((copy) => `the human says that "${copy}" is "${id}" of the board`)),
);

When('these come at the same moment, in this order:', (world: TFlowWorld, table: DataTable) =>
  world.its(AtOnce).ask(table.raw().map(([asked = '']) => asked)),
);

Then('one of the two answers is taken, and the other is refused', (world: TFlowWorld) => {
  const came = world.its(AtOnce).results.map(({ status }) => status);
  expect(came.sort()).toEqual(['fulfilled', 'rejected']);
});

Then(
  'the board has 2 repositories, one that is ready and then one that is not trusted',
  async (world: TFlowWorld) => {
    const { repositories } = await its(world).board();
    expect(repositories.shown.map(({ standing }) => standing)).toEqual(['ready', 'not-trusted']);
  },
);

Then('only the second of them is refused', (world: TFlowWorld) => {
  const came = world.its(AtOnce).results.map(({ status }) => status);
  expect(came).toEqual(['fulfilled', 'rejected', 'fulfilled']);
});

Then('the last of them has found {string} of the board', async (world: TFlowWorld, id: string) => {
  const last = world.its(AtOnce).results.at(-1);
  expect(last).toMatchObject({ status: 'fulfilled' });
  const { repositories } = await its(world).board();
  if (last?.status === 'fulfilled') expect(last.value).toBe(repositories.find(id));
});

/** Whichever came first. The other may have been refused, or have found it there. */
Then(
  '{string} of the board is ready in {string} if the answer was taken, and otherwise not trusted in {string}',
  async (world: TFlowWorld, id: string, copy: string, moved: string) => {
    const [answer, opened] = world.its(AtOnce).results;
    const isTaken = answer?.status === 'fulfilled';
    expect(isTaken || opened?.status === 'fulfilled').toBe(true);
    const { repositories } = await its(world).board();
    expect(repositories.find(id)?.shown).toMatchObject(
      isTaken
        ? { directory: await its(world).path(copy), standing: 'ready' }
        : { directory: await its(world).path(moved), standing: 'not-trusted' },
    );
  },
);

// A database that keeps no trust, as when the disk is full or the server is killed at that moment

/** The tables that an answer writes to, as they were when the database stopped to take any. */
class KeptBefore {
  tables: unknown = null;
}

const tablesOf = async (world: TFlowWorld) => {
  const board = await its(world).board();
  return ['repositories', 'trust', 'work'].map((table) => board.rows(table));
};

Given(
  'the database can keep no trust, and says {string}',
  async (world: TFlowWorld, words: string) => {
    const { database } = await its(world).board();
    database.execute(`CREATE TEMP TRIGGER keeps_none BEFORE INSERT ON trust
      BEGIN SELECT RAISE(ABORT, '${words}'); END;`);
    world.its(KeptBefore).tables = await tablesOf(world);
  },
);

When('the database can keep it again', async (world: TFlowWorld) => {
  (await its(world).board()).database.execute('DROP TRIGGER keeps_none');
});

Then(
  'that fails with {string}, and the database is as it was before',
  async (world: TFlowWorld, words: string) => {
    expect(its(world).refusal.message).toContain(words);
    expect(await tablesOf(world)).toEqual(world.its(KeptBefore).tables);
  },
);

Then(
  'the repository in {string} has the mark that it had in {string}',
  async (world: TFlowWorld, folder: string, before: string) => {
    const mark = await its(world).read(`${folder}/.git/t-flow/mark`);
    expect(mark).toBe(its(world).markBefore(before));
  },
);
