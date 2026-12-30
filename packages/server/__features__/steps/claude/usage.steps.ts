import type { Usage } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SessionReference } from '../../../src/agents/claude/session-reference.js';
import { Claude, OLD_SESSION } from './claude.js';
import { says, turnEnds } from './messages.js';

// What an agent spends, how full its context is, and what of that T-Flow stores.

/** The requests to the model that Claude Code has told of: each has an id. */
class Requests {
  private count = 0;
  private last = 0;

  constructor(private readonly world: TFlowWorld) {}

  async next(read: number, written: number): Promise<void> {
    this.count += 1;
    this.last = read;
    await this.tells(read, written);
  }

  lastAgain(written: number): Promise<void> {
    return this.tells(this.last, written);
  }

  private tells(read: number, written: number): Promise<void> {
    const id = `request-${this.count}`;
    return this.world.its(Claude).tellsOf(says('I am on it.', { read, written }, id));
  }
}

When(
  'a request reads/read {int} tokens and writes/wrote {int}',
  (world: TFlowWorld, read: number, written: number) => world.its(Requests).next(read, written),
);

When(
  'Claude Code tells of that request again, which by now wrote {int}',
  (world: TFlowWorld, written: number) => world.its(Requests).lastAgain(written),
);

/** What Claude Code has counted in the process that runs, and in those that it goes on from. */
const turnEndsAt = (
  world: TFlowWorld,
  inputTokens: number,
  outputTokens: number,
  costUsd: number,
) => {
  const claude = world.its(Claude);
  const count = { inputTokens, outputTokens, costUsd };
  return claude.tellsOf(turnEnds(claude.idsOfAll, { count }));
};

When(
  'its turn ends, and Claude Code has counted {int} tokens read, {int} written, and {float} dollars',
  turnEndsAt,
);

Given(
  'its turn ended, and Claude Code had counted {int} tokens read, {int} written, and {float} dollars',
  turnEndsAt,
);

/** All that the work has cost, over every process of its agent. Dollars are compared to the hundredth of a cent. */
Then(
  'the work has cost {int} tokens read, {int} written, and {float} dollars',
  (world: TFlowWorld, read: number, written: number, dollars: number) => {
    const { inputTokens, outputTokens, costUsd } = world.its(Claude).heard.usage.at(-1) ?? {};
    expect([inputTokens, outputTokens]).toEqual([read, written]);
    expect(costUsd).toBeCloseTo(dollars, 4);
  },
);

// An agent that is picked up, and what is stored of it

const countsIn = (table: DataTable): Usage[] =>
  table.hashes().map(({ read, written, dollars }) => ({
    inputTokens: Number(read),
    outputTokens: Number(written),
    costUsd: Number(dollars),
  }));

/** It is there once a step after this one says what Claude Code has kept of it. */
Given(
  'a Claude agent that T-Flow picks up, whose work has cost {int} tokens read, {int} written, and {float} dollars',
  (world: TFlowWorld, inputTokens: number, outputTokens: number, costUsd: number) => {
    world.its(Claude).assignment.usage = { inputTokens, outputTokens, costUsd };
  },
);

Given(
  'Claude Code has kept one of these counts of it:',
  async (world: TFlowWorld, table: DataTable) => {
    const claude = world.its(Claude);
    await claude.pickUp(new SessionReference(OLD_SESSION, countsIn(table)).toString());
    await claude.does(() => claude.agent.instruct({ text: 'Go on.', holdsOutsideText: false }));
  },
);

Given(
  'T-Flow was stopped in the middle of that turn, and has picked the agent up again',
  async (world: TFlowWorld) => {
    const claude = world.its(Claude);
    const { agent, heard, assignment } = claude;
    await claude.does(() => agent.stop());
    assignment.usage = heard.usage.at(-1) ?? assignment.usage;
    await claude.pickUp(agent.reference);
    await claude.does(() => claude.agent.instruct({ text: 'Go on.', holdsOutsideText: false }));
  },
);

class Stored {
  text = '';
}

Given(
  'T-Flow stored the session {string} of an agent, with these counts:',
  (world: TFlowWorld, session: string, table: DataTable) => {
    world.its(Stored).text = new SessionReference(session, countsIn(table)).toString();
  },
);

Given('T-Flow stored this of an agent:', (world: TFlowWorld, stored: DocString) => {
  world.its(Stored).text = `${stored}`;
});

When('T-Flow picks the agent up by that', (world: TFlowWorld) =>
  world.its(Claude).pickUp(world.its(Stored).text),
);

When(
  'T-Flow picks the agent up by that, and tells it {string}',
  async (world: TFlowWorld, text: string) => {
    const claude = world.its(Claude);
    await claude.pickUp(world.its(Stored).text);
    await claude.does(() => claude.agent.instruct({ text, holdsOutsideText: false }));
  },
);

const storedNow = (world: TFlowWorld) => SessionReference.read(world.its(Claude).agent.reference);

Then('it is the agent of the session {string}', (world: TFlowWorld, session: string) => {
  expect(storedNow(world)?.session).toBe(session);
});

Then('Claude Code begins a new session', (world: TFlowWorld) => {
  expect(world.its(Claude).process.session.isNew).toBe(true);
});

Then('the counts that T-Flow stores of the agent are:', (world: TFlowWorld, table: DataTable) => {
  expect(storedNow(world)?.kept).toEqual(countsIn(table));
});

// How full its context is

Given(
  'its context holds {int} of {int} tokens',
  (world: TFlowWorld, totalTokens: number, maxTokens: number) => {
    world.its(Claude).code.context = async () => ({ totalTokens, maxTokens });
  },
);

Given('Claude Code cannot say any more how full the context is', (world: TFlowWorld) => {
  world.its(Claude).code.context = async () => {
    throw new Error('The process has ended.');
  };
});

When('the model answers/answered in the middle of its turn', (world: TFlowWorld) =>
  world.its(Requests).next(20_000, 4),
);

When(
  'the model answers in the middle of its turn, {int} seconds later',
  async (world: TFlowWorld, seconds: number) => {
    await world.its(Claude).time.pass(seconds * 1_000);
    await world.its(Requests).next(21_000, 4);
  },
);

const contexts = (world: TFlowWorld) =>
  world.its(Claude).heard.heard.filter((said) => said.startsWith('context: '));

Then(
  'T-Flow was told that the context holds, one after the other:',
  (world: TFlowWorld, table: DataTable) => {
    expect(contexts(world)).toEqual(table.raw().map(([held]) => `context: ${held}`));
  },
);

Then('T-Flow was told {int} times how full the context is', (world: TFlowWorld, times: number) => {
  expect(contexts(world)).toHaveLength(times);
});
