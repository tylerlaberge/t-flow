import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { Listening } from '../sessions/listening.js';
import { KeptErrors, PLACE_IN_THE_CODE } from './kept-errors.js';
import { withKeys } from './with-keys.js';

// The errors that T-Flow keeps for the app: all of them when it asks, and each as it happens.

const kept = (world: TFlowWorld) => world.its(KeptErrors);

Then('T-Flow keeps no errors', async (world: TFlowWorld) => {
  expect(await kept(world).all()).toEqual({ errors: [], dropped: 0 });
});

Given('T-Flow keeps {int} error(s)', async (world: TFlowWorld, count: number) => {
  expect((await kept(world).all()).errors).toHaveLength(count);
});

/**
 * All of them. The cause has the words under "why it says so" in it. The work goes by its title, and where
 * there is none the error is about no work.
 */
Then(
  'T-Flow keeps these errors, the newest first:',
  async (world: TFlowWorld, table: DataTable) => {
    const expected = table.hashes().map((row) => ({
      message: row['what it could not do'],
      cause: expect.stringContaining(row['why it says so'] ?? ''),
      work: row['about the work'] ? world.work.called(row['about the work']) : null,
    }));
    const { errors, dropped } = await kept(world).all();
    expect(errors.map(({ message, cause, work }) => ({ message, cause, work }))).toEqual(expected);
    expect(dropped).toBe(0);
  },
);

Then('that error has a time between the start of T-Flow and now', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { startedAt } = await api.project();
  const at = Date.parse((await kept(world).only()).at);
  expect(at).toBeGreaterThanOrEqual(Date.parse(startedAt));
  expect(at).toBeLessThanOrEqual(Date.now());
});

Then(
  'that error has details, with its cause and the places in the code of T-Flow that it went through',
  async (world: TFlowWorld) => {
    const { cause, details } = await kept(world).only();
    expect(details).toContain(cause);
    expect(details).toMatch(PLACE_IN_THE_CODE);
  },
);

Then('each of them has an id of its own', async (world: TFlowWorld) => {
  const ids = (await kept(world).all()).errors.map(({ id }) => id);
  expect(ids).not.toContain('');
  expect(new Set(ids).size).toBe(ids.length);
});

// As they happen

const told = (world: TFlowWorld) => world.its(Listening).all('server-error');

Then(
  'the app is told of {int} error(s), just as T-Flow keeps it/them',
  async (world: TFlowWorld, count: number) => {
    await expect.poll(() => told(world)).toHaveLength(count);
    expect(told(world).toReversed()).toEqual((await kept(world).all()).errors);
  },
);

// Whether a key is in them

/** What is looked through: the whole of what T-Flow sent, as it came. */
const PLACES: Record<string, (world: TFlowWorld) => unknown | Promise<unknown>> = {
  'the refusal and its details': ({ request }) => {
    const { message, details } = request.refusal;
    if (details === null) throw new Error('The refusal has no details.');
    return { message, details };
  },
  'the 1 error that T-Flow keeps': (world) => kept(world).only(),
  'the 1 error that the app is told of': async (world) => {
    await expect.poll(() => told(world)).toHaveLength(1);
    return told(world);
  },
};

for (const [name, sent] of Object.entries(PLACES)) {
  Then(`{string} is nowhere in ${name}`, async (world: TFlowWorld, written: string) => {
    expect(JSON.stringify(await sent(world))).not.toContain(await withKeys(world, written));
  });

  Then(
    `no {int} characters in a row of the key of T-Flow are in ${name}`,
    async (world: TFlowWorld, length: number) => {
      const key = await withKeys(world, '{key}');
      const all = JSON.stringify(await sent(world));
      const pieces = Array.from({ length: key.length - length + 1 }, (_, at) =>
        key.slice(at, at + length),
      );
      expect(pieces.filter((piece) => all.includes(piece))).toEqual([]);
    },
  );
}
