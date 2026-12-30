import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { NotNow } from '../../../src/agents/not-now.js';
import type { AgentOrder } from '../../../src/work/follow-ups.js';
import { PoolByItself } from './pool.js';

// The agents that T-Flow has, one for each piece of work, with no server around them: whom an order reaches, and
// what comes back of one that reaches nobody.

const pool = (world: TFlowWorld) => world.its(PoolByItself);

const instructing = (work: string, text: string): AgentOrder => ({
  kind: 'instruct',
  work,
  instruction: { text, holdsOutsideText: false },
});

const writing = (work: string, text: string): AgentOrder => ({
  kind: 'tell',
  work,
  message: { text, files: [] },
});

// How it stands

const isWithoutWorktree = (world: TFlowWorld, work: string) => {
  pool(world).missing.set(work, new Error('Its worktree is gone.'));
};

Given('the worktree of {string} is gone', isWithoutWorktree);

Given('the worktree of {string} was deleted', isWithoutWorktree);

Given('the repository of {string} has just gone', (world: TFlowWorld, work: string) => {
  pool(world).missing.set(work, new NotNow('switchyard'));
});

Given('agents that never come to their end', (world: TFlowWorld) => {
  pool(world).ending = () => new Promise(() => {});
});

Given('agents that cannot be ended, since they are gone already', (world: TFlowWorld) => {
  pool(world).ending = async () => {
    throw new Error('It is gone already.');
  };
});

// What is to reach an agent

When(
  'T-Flow tells/told the agent of {string}: {string}',
  (world: TFlowWorld, work: string, text: string) => pool(world).carryOut(instructing(work, text)),
);

When(
  'the human writes to the agent of {string}: {string}',
  (world: TFlowWorld, work: string, text: string) => pool(world).carryOut(writing(work, text)),
);

When(
  'the human answers the question {string} of the agent of {string} with {string}',
  (world: TFlowWorld, question: string, work: string, text: string) =>
    pool(world).carryOut({
      kind: 'answer',
      work,
      question: { id: 'question-1', kind: 'question', question, detail: null, options: [] },
      answer: { text },
    }),
);

When('T-Flow has the agent of {string} stop', (world: TFlowWorld, work: string) =>
  pool(world).carryOut({ kind: 'interrupt', work }),
);

When('T-Flow ends the agent of {string}', (world: TFlowWorld, work: string) =>
  pool(world).carryOut({ kind: 'dismiss', work }),
);

When(
  'the human writes to the agent of {string}, of whose repository T-Flow knows that it is gone: {string}',
  (world: TFlowWorld, work: string, text: string) => pool(world).putOff(writing(work, text)),
);

When(
  'T-Flow has this for the agent of {string}, of whose repository it knows that it is gone: {string}',
  (world: TFlowWorld, work: string, text: string) => pool(world).putOff(instructing(work, text)),
);

// What came of it

Then('no agent was started', (world: TFlowWorld) => {
  expect(pool(world).assignments).toEqual([]);
});

Then('no agent was started, and no worktree was looked for', (world: TFlowWorld) => {
  expect(pool(world).assignments).toEqual([]);
  expect(pool(world).worktreesLookedFor).toBe(0);
});

Then('this happened to the agents, in this order:', (world: TFlowWorld, table: DataTable) => {
  expect(pool(world).happened).toEqual(table.raw().flat());
});

Then(
  'the agent of {string} has failed with {string}, and did not hear this:',
  (world: TFlowWorld, work: string, why: string, text: DocString) => {
    expect(pool(world).listenerOf(work).heard).toEqual([`failed: ${why}, untold: ${text}`]);
  },
);

Then(
  'the agent of {string} has not failed, and did not hear this:',
  (world: TFlowWorld, work: string, text: DocString) => {
    expect(pool(world).listenerOf(work).heard).toEqual([`could not hear: ${text}`]);
  },
);

Then(
  'the agent of {string} has not failed, and nothing comes back',
  (world: TFlowWorld, work: string) => {
    expect(pool(world).listenerOf(work).heard).toEqual([]);
  },
);

/** The words have quotation marks in them. */
Then(
  /^the log of the agents says "(.*)", and nothing else$/,
  async (world: TFlowWorld, words: string) => {
    // Nothing waits for the end of an agent, and so neither does the order to end it.
    await expect.poll(() => pool(world).logged).toEqual([words]);
  },
);

// An agent that needs to be told its work, long after it was picked up

const nowAt = (step: string) => `Your step now: ${step}`;

Given(
  'an agent that T-Flow picked up while its work was on the step {string}',
  async (world: TFlowWorld, step: string) => {
    pool(world).introduction = nowAt(step);
    await pool(world).carryOut(instructing('work-1', 'Go on.'));
  },
);

When('its work goes on to the step {string}', (world: TFlowWorld, step: string) => {
  pool(world).introduction = nowAt(step);
});

Then('that agent would now be told of its work {string}', (world: TFlowWorld, words: string) => {
  const [assignment] = pool(world).assignments;
  expect(assignment?.introduction.text).toBe(words);
});
