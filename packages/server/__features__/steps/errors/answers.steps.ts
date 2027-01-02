import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';
import { PLACE_IN_THE_CODE } from './kept-errors.js';

// What the answer says to a request that T-Flow failed at. Its status and its code are for
// `work/requests.steps.ts`.

/** What it says, without the status and the code before it. */
function reasonOf(world: TFlowWorld): string {
  const { status, code, message } = world.request.refusal;
  const before = `${status} ${code}: `;
  expect(message.startsWith(before)).toBe(true);
  return message.slice(before.length);
}

function detailsOf(world: TFlowWorld): string {
  const { details } = world.request.refusal;
  if (details === null) throw new Error('The refusal has no details.');
  return details;
}

Then('the refusal begins with {string}', (world: TFlowWorld, words: string) => {
  expect(reasonOf(world).slice(0, words.length)).toBe(words);
});

Then('the refusal has the words {string}', (world: TFlowWorld, words: string) => {
  expect(reasonOf(world)).toContain(words);
});

Then('the refusal does not have the words {string}', (world: TFlowWorld, words: string) => {
  expect(reasonOf(world)).not.toContain(words);
});

Then(
  'the refusal has details, with the words {string} and the places in the code of T-Flow that the error went through',
  (world: TFlowWorld, words: string) => {
    expect(detailsOf(world)).toContain(words);
    expect(detailsOf(world)).toMatch(PLACE_IN_THE_CODE);
  },
);

Then('the refusal has no details', (world: TFlowWorld) => {
  expect(world.request.refusal.details).toBeNull();
});

/** One right under the other, and just once. */
Then(
  'T-Flow printed {string}, and under it the details of the refusal',
  async (world: TFlowWorld, words: string) => {
    const { server } = await world.tFlow();
    expect(server.output.split(`${words}\n${detailsOf(world)}\n`)).toHaveLength(2);
  },
);

/** The terminal is told of the error whole, which says how long it was. */
Then(
  'the refusal has {int} characters of the cause, and then says how many more there are',
  async (world: TFlowWorld, kept: number) => {
    const { server } = await world.tFlow();
    const [, whole = ''] = server.output.match(/\nGitFailure: ([\s\S]*?)\n {4}at /) ?? [];
    expect(whole.length).toBeGreaterThan(30_000);
    expect(reasonOf(world)).toBe(
      `T-Flow failed to do this: ${whole.slice(0, kept)}\n… (${whole.length - kept} more characters)`,
    );
  },
);
