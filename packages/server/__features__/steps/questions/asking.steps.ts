import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SessionLines } from '../sessions/session-lines.js';

// What the human is asked, whole, and what they may answer.

/** The answers to pick from, in their order, with nothing said of each. */
const optionsIn = (table: DataTable) =>
  table
    .raw()
    .flat()
    .map((label) => ({ label, description: null }));

Then(
  'the work waits for an answer of the human on the step {string}',
  async (world: TFlowWorld, step: string) => {
    expect(await world.workNow()).toMatchObject({ state: 'asking', needsYou: true, step });
  },
);

Then(
  'the human is asked {string}, with the detail {string} and these answers:',
  async (world: TFlowWorld, question: string, detail: string, table: DataTable) => {
    const { id: _, ...asked } = (await world.workNow()).question ?? { id: null };
    expect(asked).toEqual({ kind: 'question', question, detail, options: optionsIn(table) });
  },
);

Then(
  'the human is asked to allow {string}, with these answers:',
  async (world: TFlowWorld, question: string, table: DataTable) => {
    const { id: _, ...asked } = (await world.workNow()).question ?? { id: null };
    const options = optionsIn(table);
    expect(asked).toEqual({ kind: 'permission', question, detail: null, options });
  },
);

// Answering in other ways than by one of the answers offered

When(
  'the human answers/answered in their own words {string}',
  async (world: TFlowWorld, text: string) => {
    const { api } = await world.tFlow();
    await world.request.send(api.answer(world.work.id, { text }));
  },
);

When('the human answers with spaces', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.answer(world.work.id, { text: '  ' }));
});

/** An agent acts only in its turn, and one that waits for an answer has none. */
When('its agent tries to say {string}', async (world: TFlowWorld, text: string) => {
  const { agents } = await world.tFlow();
  await world.request.send(agents.of(world.work).says(text));
});

// The question as it stands in the session

Given(
  'the last line of the session is the question {string}, with no answer yet',
  async (world: TFlowWorld, question: string) => {
    const lines = world.its(SessionLines);
    const last = (await lines.all()).at(-1);
    expect(last).toMatchObject({ kind: 'question', question: { question }, answer: null });
    if (last) lines.pointAt(last);
  },
);

Then('that same line now has the answer {string}', async (world: TFlowWorld, answer: string) => {
  expect(await world.its(SessionLines).thatLine()).toMatchObject({ kind: 'question', answer });
});

/** What they wrote while the agent asked is its answer, and is not told a second time. */
Then('the session has no message of the human', async (world: TFlowWorld) => {
  expect(await world.its(SessionLines).only('message')).toEqual([]);
});
