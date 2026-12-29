import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FollowThrough } from '../../../src/moves/follow-through.js';
import { RepositoryOnBoard } from '../../../src/repositories/repository-on-board.js';
import { type AgentOrder, FollowUps } from '../../../src/work/follow-ups.js';
import { HeldTime } from '../../fakes/held-time.js';

// What one move leaves to be done in several repositories, with one piece of work in each, by the same name.

/** Nothing is asked of a repository here but whether it is there. */
const THERE: RepositoryOnBoard = Object.create(RepositoryOnBoard.prototype);

/** T-Flow's side of it, and what came of each order. */
class LeftToDo {
  /** Those that are there. Nothing of the others can be done but the end of an agent. */
  readonly ready = new Set<string>();
  readonly hangs = new Set<string>();
  readonly carriedOut: string[][] = [];
  readonly putOff: string[][] = [];
  readonly time = new HeldTime();
  /** Whether whoever asked for the move still waits. */
  isWaitedFor = false;
  private readonly followThrough = new FollowThrough(
    {
      carryOut: (order) => {
        if (this.hangs.has(order.work)) return new Promise(() => {});
        this.carriedOut.push([order.work, inWords(order)]);
        return Promise.resolve();
      },
      putOff: async (order) => void this.putOff.push([order.work, inWords(order)]),
    },
    { find: () => THERE, isReady: async (repository) => this.ready.has(repository) },
    { discard: async () => {} },
    { error: () => {} },
  );

  constructor(world: TFlowWorld) {
    void world.closing.add(async () => this.time.release());
  }

  /** In each of them, the first of which is where the human waits. */
  async leaves(repositories: string[], instruction: string): Promise<void> {
    const moves = new Map(
      repositories.map((repository): [string, FollowUps] => {
        const followUps = new FollowUps();
        const told = { text: instruction, holdsOutsideText: false };
        followUps.add({ kind: 'instruct', work: repository, instruction: told });
        followUps.add({ kind: 'dismiss', work: repository });
        return [repository, followUps];
      }),
    );
    this.isWaitedFor = true;
    void this.time
      .inside(() => this.followThrough.carryOut(moves))
      .then(() => {
        this.isWaitedFor = false;
      });
    await this.time.pass(0);
  }
}

function inWords(order: AgentOrder): string {
  if (order.kind === 'instruct') return `tell the agent "${order.instruction.text}"`;
  if (order.kind === 'dismiss') return 'end the agent';
  throw new Error(`No scenario leaves the order "${order.kind}".`);
}

const left = (world: TFlowWorld) => world.its(LeftToDo);

Given(
  'the repository {string} is there, and the repository {string} is not',
  (world: TFlowWorld, there: string, _gone: string) => {
    left(world).ready.add(there);
  },
);

When(
  'a move leaves it to be done in both that the agent is told {string}, and then ended',
  (world: TFlowWorld, text: string) => left(world).leaves(['switchyard', 'harbor'], text),
);

Given(
  'the repositories {string}, {string} and {string} are there, and nothing in {string} ever comes to an end',
  (world: TFlowWorld, ...named: string[]) => {
    const hangs = named.pop() ?? '';
    for (const repository of named) left(world).ready.add(repository);
    left(world).hangs.add(hangs);
  },
);

When(
  'the human makes a move in {string} that leaves it to be done in all three that the agent is told {string}, and then ended',
  (world: TFlowWorld, asked: string, text: string) => {
    const others = [...left(world).ready].filter((repository) => repository !== asked);
    return left(world).leaves([asked, ...others], text);
  },
);

/** The orders of one repository come in their order. Which repository is first is not said. */
const byRepository = (orders: string[][]) =>
  orders.toSorted(([one = ''], [other = '']) => one.localeCompare(other));

Then('this is/was carried out:', (world: TFlowWorld, table: DataTable) => {
  expect(byRepository(left(world).carriedOut)).toEqual(byRepository(table.rows()));
});

Then('this is put off until the repository is back:', (world: TFlowWorld, table: DataTable) => {
  expect(left(world).putOff).toEqual(table.rows());
});

Then(
  'the human still waits after {float} seconds, and no more after {int}',
  async (world: TFlowWorld, waiting: number, over: number) => {
    await left(world).time.pass(waiting * 1_000);
    expect(left(world).isWaitedFor).toBe(true);
    await left(world).time.pass(over * 1_000 - waiting * 1_000);
    expect(left(world).isWaitedFor).toBe(false);
  },
);
