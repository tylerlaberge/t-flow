import { ApiRefusal } from '@t-flow/testing/api/api-client';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

// What the human does to the agent of a piece of work: "the work" is the one that was spoken of last. It
// may be refused, and what comes of it is for the steps after it to say. What they did before the scenario
// begins is with the shared steps.

When('the human pauses the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.pause(world.work.id));
});

When('the human pauses the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.pause(world.work.called(title)));
});

When('the human resumes the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.resume(world.work.id));
});

When('the human resumes the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.resume(world.work.called(title)));
});

When('the human interrupts the agent', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.interrupt(world.work.id));
});

When('the human retries/retried the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.retry(world.work.id));
});

When('the human starts the work now', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.startNow(world.work.id));
});

/** Its state, by the one word that T-Flow has for it. */
Then('the work is now {word}', async (world: TFlowWorld, state: string) => {
  expect((await world.workNow()).state).toBe(state);
});

Then('the work {string} is now {word}', async (world: TFlowWorld, title: string, state: string) => {
  const { api } = await world.tFlow();
  expect((await api.work(world.work.called(title))).state).toBe(state);
});

Then('the work needs the human', async (world: TFlowWorld) => {
  expect((await world.workNow()).needsYou).toBe(true);
});

Then(
  'the work says nothing of the command {string}',
  async (world: TFlowWorld, command: string) => {
    expect((await world.workNow()).live ?? '').not.toContain(command);
  },
);

Then('the work failed with {string}', async (world: TFlowWorld, failure: string) => {
  expect(await world.workNow()).toMatchObject({ state: 'failed', failure });
});

Then('the work says nothing of a failure( any more)', async (world: TFlowWorld) => {
  expect((await world.workNow()).failure).toBeNull();
});

/** An agent acts only in its turn, and one that was stopped has none. */
Then('its agent does nothing any more', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  const acting = agents.of(world.work).says('Still at it.');
  await expect(acting).rejects.toThrow(ApiRefusal);
  await expect(acting).rejects.toMatchObject({ code: 'not_working' });
});

/** It is its turn again: what it says is taken in, and stands at the end of its session. */
Then('its agent goes on', async (world: TFlowWorld) => {
  const { api, agents } = await world.tFlow();
  await agents.of(world.work).says('Going on.');
  const { entries } = await api.session(world.work.id);
  expect(entries.at(-1)).toMatchObject({ kind: 'text', text: 'Going on.' });
});

/** Everything since the work was added: its steps, and what followed. */
Then('its agent was told {int} thing(s) in all', async (world: TFlowWorld, count: number) => {
  const { agents } = await world.tFlow();
  expect(await agents.of(world.work).told()).toHaveLength(count);
});

Then('its agent was told nothing yet', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  expect(await agents.of(world.work).told()).toEqual([]);
});
