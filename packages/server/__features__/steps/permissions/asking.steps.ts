import { askedCallIn } from '@t-flow/testing/features/asked-calls';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';
import { SessionLines } from '../sessions/session-lines.js';

/** Both where the work says what it waits for, and in the session. What the table leaves out is not there. */
Then(
  'the human is asked to allow {string}, and told all of that call, in the session too:',
  async (world: TFlowWorld, question: string, table: DataTable) => {
    const asked = { kind: 'permission', question, call: askedCallIn(table) };
    expect((await world.workNow()).question).toMatchObject(asked);
    const inSession = (await world.its(SessionLines).only('question')).at(-1);
    expect(inSession).toMatchObject({ question: asked, answer: null });
  },
);

Then(
  'the session has the permission for {string}, answered with {string}',
  async (world: TFlowWorld, question: string, answer: string) => {
    const asked = await world.its(SessionLines).only('question');
    expect(asked.at(-1)).toMatchObject({ question: { kind: 'permission', question }, answer });
  },
);
