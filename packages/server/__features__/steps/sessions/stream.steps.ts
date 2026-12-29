import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Listening } from './listening.js';

// What the app is told as it happens, by the stream that it keeps open. A step waits until it was told.

Given('the app listens to what changes', async (world: TFlowWorld) => {
  await world.its(Listening).begin();
});

Given('the app lost the link, right after it heard {string}', (world: TFlowWorld, said: string) =>
  world.its(Listening).loseItAfter(said),
);

When('the app listens again, and says what it heard last', (world: TFlowWorld) =>
  world.its(Listening).beginAgain(),
);

When('the human discards the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.removeWork(world.work.id));
});

// Of the work

/** What a row of the table asks of the work, as T-Flow has it. */
function workWith(table: DataTable): object {
  const asked = table.raw().map(([what = '', value = '']): Partial<Work> | object => {
    if (what === 'title' || what === 'state' || what === 'step') return { [what]: value };
    if (what === 'needs the human') return { needsYou: value === 'yes' };
    if (what === 'happens now') return { live: value };
    if (what === 'handoff to judge') return { handoff: expect.objectContaining({ title: value }) };
    throw new Error(`Work says nothing of "${what}".`);
  });
  return expect.objectContaining(Object.assign({}, ...asked));
}

Then('the app is told this of the work:', async (world: TFlowWorld, table: DataTable) => {
  const told = () => world.its(Listening).ofWork(world.work.id);
  await expect.poll(told).toContainEqual(workWith(table));
});

/** The whole of it: the last that the app was told is what T-Flow answers when it is asked. */
Then('the app has the whole work as it now stands', async (world: TFlowWorld) => {
  const now = await world.workNow();
  await expect.poll(() => world.its(Listening).ofWork(world.work.id).at(-1)).toEqual(now);
});

Then('the app is told that the work is gone', async (world: TFlowWorld) => {
  const gone = () => world.its(Listening).all('removed');
  await expect.poll(gone).toEqual([{ id: world.work.id }]);
});

// Of its session

Then(
  'the app is told that the agent said this, and nothing else:',
  async (world: TFlowWorld, table: DataTable) => {
    const said = () =>
      world
        .its(Listening)
        .linesOf(world.work.id)
        .flatMap(({ kind, text }) => (kind === 'text' ? [text] : []));
    await expect.poll(said).toEqual(table.raw().flat());
  },
);

/** The states of every tool call that it was told of, and whether all were one line of the session. */
Then(
  'the app is told of that call first as {string} and then as {string}, in one and the same line',
  async (world: TFlowWorld, ...states: string[]) => {
    const calls = () =>
      world
        .its(Listening)
        .linesOf(world.work.id)
        .filter(({ kind }) => kind === 'tool');
    await expect.poll(() => calls().map(({ state }) => state)).toEqual(states);
    expect(new Set(calls().map(({ id }) => id)).size).toBe(1);
  },
);

Then(
  'the app is told that the message {string} waits to be read',
  async (world: TFlowWorld, text: string) => {
    const queues = () => world.its(Listening).queuesOf(world.work.id);
    await expect.poll(() => queues().at(-1)).toEqual([text]);
  },
);

Then(
  'the app is told that the agent read {string}, and that no message waits any more',
  async (world: TFlowWorld, text: string) => {
    const listening = world.its(Listening);
    const read = () =>
      listening
        .linesOf(world.work.id)
        .flatMap((line) => (line.kind === 'message' ? [line.text] : []));
    await expect.poll(read).toEqual([text]);
    await expect.poll(() => listening.queuesOf(world.work.id).at(-1)).toEqual([]);
  },
);

// Of the whole board

Then(
  'the app is told that {int} piece(s) of work need(s) the human, that {int} of {int} agents run and that none is queued',
  async (world: TFlowWorld, needsYou: number, running: number, limit: number) => {
    const project = () => world.its(Listening).all('project').at(-1);
    const agents = { running, limit, queued: 0 };
    await expect.poll(project).toMatchObject({ needsYou, agents });
  },
);
