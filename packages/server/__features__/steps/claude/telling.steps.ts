import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Claude, givenTo } from './claude.js';

// A Claude agent, what it is told, and what of that Claude Code is given to read. Each step waits until all
// that it leads to has happened.

Given('a Claude agent', (world: TFlowWorld) => world.its(Claude).startAgent());

Given('a Claude agent that T-Flow picks up from the session it had', (world: TFlowWorld) =>
  world.its(Claude).pickUpAnOldOne(),
);

const tells = (world: TFlowWorld, text: string, holdsOutsideText: boolean) => {
  const claude = world.its(Claude);
  return claude.does(() => claude.agent.instruct({ text, holdsOutsideText }));
};

When('T-Flow tells/told the Claude agent {string}', (world: TFlowWorld, text: string) =>
  tells(world, text, false),
);

When(
  'T-Flow tells/told the Claude agent {string}, which are words from outside',
  (world: TFlowWorld, text: string) => tells(world, text, true),
);

When(
  'T-Flow tells the Claude agent this, which are words from outside:',
  (world: TFlowWorld, text: DocString) => tells(world, `${text}`, true),
);

When('the human writes/wrote {string} to the Claude agent', (world: TFlowWorld, text: string) => {
  const claude = world.its(Claude);
  return claude.does(() => claude.agent.tell({ text, files: [] }));
});

When(
  'the human answers {string} to the question {string}, for which the Claude agent no longer waits',
  (world: TFlowWorld, text: string, question: string) => {
    const claude = world.its(Claude);
    const asked = { id: 'question-1', kind: 'question' as const, question, detail: null };
    return claude.does(() => claude.agent.answer({ ...asked, options: [] }, { text }));
  },
);

When('T-Flow stops/stopped the Claude agent', (world: TFlowWorld) => {
  const claude = world.its(Claude);
  return claude.does(() => claude.agent.interrupt());
});

// What Claude Code is given

Then(
  'Claude Code is given one message, as {word}:',
  (world: TFlowWorld, sentAs: string, text: DocString) => {
    expect(world.its(Claude).given).toEqual([{ text: `${text}`, sentAs }]);
  },
);

Then(
  'Claude Code is given these messages, in this order:',
  (world: TFlowWorld, table: DataTable) => {
    const given = world.its(Claude).given;
    expect(given.map(({ text, sentAs }) => ({ message: text, 'sent as': sentAs }))).toEqual(
      table.hashes(),
    );
  },
);

/** The process that was started last: whatever the ones before it were given is left out. */
Then(
  'the newest process is given one message, as {word}:',
  (world: TFlowWorld, sentAs: string, text: DocString) => {
    expect(givenTo(world.its(Claude).process)).toEqual([{ text: `${text}`, sentAs }]);
  },
);

Then(
  'the new session is given one message, as {word}:',
  (world: TFlowWorld, sentAs: string, text: DocString) => {
    const { process } = world.its(Claude);
    expect(process.session.isNew).toBe(true);
    expect(givenTo(process)).toEqual([{ text: `${text}`, sentAs }]);
  },
);
