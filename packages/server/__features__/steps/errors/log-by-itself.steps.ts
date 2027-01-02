import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { LogByItself } from './log-by-itself.js';

// The log of T-Flow, with no server around it: what it keeps, what it lets go, and whom it tells.

const its = (world: TFlowWorld) => world.its(LogByItself);

/** An error that says so much of where it came from, and nothing else. */
function errorOfLength(length: number): Error {
  const error = new Error('too long');
  error.stack = 'x'.repeat(length);
  return error;
}

/** The error that the last step told the log of. */
class LastError {
  error = new Error('None was told of yet.');
}

// What it is told

When(
  'the log is told at {word} of {string}, for the error {string}, about {string}',
  async (world: TFlowWorld, time: string, message: string, cause: string, work: string) => {
    its(world).clock.time = time;
    world.its(LastError).error = new Error(cause);
    await its(world).tell(message, world.its(LastError).error, work);
  },
);

When('the log is told of {string}, and of no cause', (world: TFlowWorld, message: string) =>
  its(world).tell(message),
);

When(
  'the log is told of {string}, because of the words {string}',
  (world: TFlowWorld, message: string, words: string) => its(world).tell(message, words),
);

When(
  'the log is told of {string}, for the error {string}, which comes from the error {string}',
  (world: TFlowWorld, message: string, cause: string, behind: string) =>
    its(world).tell(message, new Error(cause, { cause: new Error(behind) })),
);

When(
  'the log is told of {int} errors, which are numbered from 1',
  async (world: TFlowWorld, count: number) => {
    for (let number = 1; number <= count; number += 1) await its(world).tell(`Error ${number}`);
  },
);

When(
  'the log is told of an error with {int} characters of details',
  async (world: TFlowWorld, length: number) => {
    world.its(LastError).error = errorOfLength(length);
    await its(world).tell('It was long.', world.its(LastError).error);
  },
);

Given('the log is/was told of {string}', (world: TFlowWorld, message: string) =>
  its(world).tell(message),
);

// What it keeps

Then(
  'the log keeps an error of {word}, {string}, with the cause {string}, about {string}',
  async (world: TFlowWorld, time: string, message: string, cause: string, work: string) => {
    const at = `2026-12-27T${time}.000Z`;
    expect(await its(world).only()).toMatchObject({ at, message, cause, work });
  },
);

Then('its details are all that the error has of where it came from', async (world: TFlowWorld) => {
  const { stack } = world.its(LastError).error;
  expect(stack).toContain('log-by-itself.steps.ts');
  expect((await its(world).only()).details).toBe(stack);
});

Then(
  'the log keeps the error {string}, with no cause, no details and no work',
  async (world: TFlowWorld, message: string) => {
    const kept = { message, cause: null, details: null, work: null };
    expect(await its(world).only()).toMatchObject(kept);
  },
);

Then(
  'the log keeps the error {string}, with the cause {string} and no details',
  async (world: TFlowWorld, message: string, cause: string) => {
    expect(await its(world).only()).toMatchObject({ message, cause, details: null });
  },
);

Then(
  'the details that the log keeps have {string} and, after it, {string}',
  async (world: TFlowWorld, first: string, second: string) => {
    const details = (await its(world).only()).details ?? '';
    expect(details).toContain(first);
    expect(details.slice(details.indexOf(first))).toContain(second);
  },
);

/** `last` is the oldest of them. */
Then(
  'the log keeps {int} of them, from number {int} down to number {int}, and says that it let {int} go',
  async (world: TFlowWorld, count: number, first: number, last: number, dropped: number) => {
    const { kept } = await its(world).log();
    const numbers = Array.from({ length: count }, (_, at) => first - at);
    expect(numbers.at(-1)).toBe(last);
    expect(kept.errors.map(({ message }) => message)).toEqual(
      numbers.map((number) => `Error ${number}`),
    );
    expect(kept.dropped).toBe(dropped);
  },
);

/** `nothing`: the text is not cut. */
Then(
  /^the log keeps (\d+) characters of the details, and then says: (.+)$/,
  async (world: TFlowWorld, count: number, words: string) => {
    const after = words === 'nothing' ? '' : `\n${words}`;
    const { details } = await its(world).only();
    expect(details === `${'x'.repeat(Number(count))}${after}`).toBe(true);
  },
);

Then('the log keeps {int} error(s)', async (world: TFlowWorld, count: number) => {
  expect((await its(world).log()).kept.errors).toHaveLength(count);
});

// Whom it tells

Then('the terminal is told of that error once, with all its details', (world: TFlowWorld) => {
  const { error } = world.its(LastError);
  expect(its(world).terminal.told).toEqual([{ message: 'It was long.', cause: error }]);
  expect(its(world).terminal.told[0]?.cause).toBe(error);
});

Given('somebody listens to the log', async (world: TFlowWorld) => {
  (await its(world).log()).follow((error) => its(world).heard.push(error));
});

Given('somebody listens to the log who fails each time', async (world: TFlowWorld) => {
  (await its(world).log()).follow(() => {
    throw new Error('The listener failed.');
  });
});

Then(
  'they heard of {string} alone, just as the log keeps it',
  async (world: TFlowWorld, message: string) => {
    const [newest] = (await its(world).log()).kept.errors;
    expect(newest?.message).toBe(message);
    expect(its(world).heard).toEqual([newest]);
  },
);

Then('whoever told the log went on', (world: TFlowWorld) => {
  expect(its(world).wentOn).toBe(1);
});
