import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';

// What comes of a limit of the Claude plan that an agent reached. That one reaches it is with the shared steps.

/** The human writes to it, so that it tries. What it does then shows that Claude answers again. */
When(
  'the agent of {string} gets an answer from Claude again, and the human pauses it',
  async (world: TFlowWorld, title: string) => {
    const { api, agents } = await world.tFlow();
    const id = world.work.called(title);
    await api.say(id, 'Try again.');
    await agents.of({ id }).says('Claude answers.');
    await world.request.send(api.pause(id));
  },
);

Then(
  'once the limit has reset, its agent was told {int} things in all',
  async (world: TFlowWorld, count: number) => {
    const { agents } = await world.tFlow();
    await expect.poll(() => agents.of(world.work).told(), { timeout: 10_000 }).toHaveLength(count);
  },
);

Then('the work does not say that it waits for a limit', async (world: TFlowWorld) => {
  expect((await world.workNow()).live ?? '').not.toContain('Claude limit');
});

Then(
  'the work {string} does not say that it waits for a limit',
  async (world: TFlowWorld, title: string) => {
    const { api } = await world.tFlow();
    expect((await api.work(world.work.called(title))).live ?? '').not.toContain('Claude limit');
  },
);
