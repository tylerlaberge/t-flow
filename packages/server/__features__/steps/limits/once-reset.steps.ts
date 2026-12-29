import { ReachedLimits } from '@t-flow/testing/features/reached-limits';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// What becomes of agents that reached a limit, once it has reset. T-Flow does it by itself, so each of these
// waits until it has.

const PATIENT = { timeout: 10_000 };

Given('T-Flow was stopped, and that limit has reset since', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.stop();
  const { resetsAt } = world.its(ReachedLimits);
  await expect.poll(() => Date.now(), PATIENT).toBeGreaterThan(resetsAt);
});

When('T-Flow starts again', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.start();
  expect(server.running).toBe(true);
});

Then(
  'once the limit has reset, the last mark in the session is {string}',
  async (world: TFlowWorld, mark: string) => {
    const { api } = await world.tFlow();
    const last = async () => {
      const { entries } = await api.session(world.work.id);
      return entries.flatMap((entry) => (entry.kind === 'marker' ? [entry.marker] : [])).at(-1);
    };
    await expect.poll(last, PATIENT).toBe(mark);
  },
);

/** The last thing that it was told says that the limit had stopped it, and to carry on. */
Then(
  'once the limit has reset, the agent of {string} is told to carry on',
  async (world: TFlowWorld, title: string) => {
    const { agents } = await world.tFlow();
    const told = () => agents.of({ id: world.work.called(title) }).lastTold();
    await expect
      .poll(told, PATIENT)
      .toContain('You were stopped because a Claude limit of the human’s plan was reached.');
    expect(await told()).toContain('Carry on with');
  },
);

Then(
  'once the limit has reset, the work {string} starts, and its agent is told {string}',
  async (world: TFlowWorld, title: string, told: string) => {
    const { api, agents } = await world.tFlow();
    const id = world.work.called(title);
    const state = async () => (await api.work(id)).state;
    await expect.poll(state, PATIENT).toBe('working');
    expect(await agents.of({ id }).lastTold()).toContain(told);
  },
);
