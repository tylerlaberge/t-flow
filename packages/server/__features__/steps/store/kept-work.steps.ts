import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { WorkByItself } from '../work/work-by-itself.js';
import { WorkInTheStore } from './kept-work.js';

// A piece of work that is kept in the database, and read from there as the next server does.

const inTheStore = (world: TFlowWorld) => world.its(WorkInTheStore);

When('T-Flow keeps/kept the work', (world: TFlowWorld) => inTheStore(world).keep());

When('its turn comes, and its agent is told', (world: TFlowWorld) => {
  const { work } = world.its(WorkByItself);
  expect(work.state).toBe('queued');
  work.start();
  expect(work.state).toBe('working');
});

/** Every field of it, whatever the scenario is about. */
Then('it is read back as it was kept', (world: TFlowWorld) => {
  const { kept, readBack } = inTheStore(world);
  expect(readBack).toEqual(kept);
});

Then(
  'what is still to be told to its agent is read back as {string}, marked as words from outside',
  (world: TFlowWorld, text: string) => {
    expect(inTheStore(world).readBack.briefing).toEqual({ text, holdsOutsideText: true });
  },
);

/** It is longer than that. */
Then(
  'what is still to be told to its agent is read back, not marked as words from outside, and begins with {string}',
  (world: TFlowWorld, words: string) => {
    const { briefing } = inTheStore(world).readBack;
    expect(briefing?.text.slice(0, words.length)).toBe(words);
    expect(briefing?.holdsOutsideText).toBe(false);
  },
);

Then('nothing is read back that is still to be told to its agent', (world: TFlowWorld) => {
  expect(inTheStore(world).readBack.briefing).toBeNull();
});

// What an agent asks to be allowed

/** What the call would write, why it was not let through, and the path that it was not let through for. */
Given(
  'its agent asks to be allowed {string}, which its runtime knows as {string}, by a call with all of this:',
  (world: TFlowWorld, question: string, reference: string, table: DataTable) => {
    const { adds = '', reason = '', 'path that is closed': blockedPath = '' } = table.rowsHash();
    world.its(WorkByItself).work.asks({
      kind: 'permission',
      question,
      detail: null,
      options: [],
      call: { removes: null, adds: { text: adds, more: 0 }, rest: null, reason, blockedPath },
      reference,
    });
  },
);

Then(
  'its question is read back as {string}, which its runtime knows as {string}, by a call with all of this:',
  (world: TFlowWorld, question: string, reference: string, table: DataTable) => {
    const { adds = '', reason = '', 'path that is closed': blockedPath = '' } = table.rowsHash();
    expect(inTheStore(world).readBack.question).toMatchObject({
      kind: 'permission',
      question,
      reference,
      call: { removes: null, adds: { text: adds, more: 0 }, rest: null, reason, blockedPath },
    });
  },
);
