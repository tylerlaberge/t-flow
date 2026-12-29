import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// A limit of the Claude plan that an agent reaches: Claude refuses it, and any other, until it resets.

const THREE_HOURS = 3 * 60 * 60;

async function reaches(
  world: TFlowWorld,
  resetsInSeconds: number,
  id = world.work.id,
): Promise<void> {
  const { agents } = await world.tFlow();
  const resetsAt = new Date(Date.now() + resetsInSeconds * 1_000).toISOString();
  await agents.of({ id }).reachesLimit({ which: '5-hour', resetsAt });
}

Given('that agent reached/reaches the 5-hour limit, which resets in 3 hours', (world: TFlowWorld) =>
  reaches(world, THREE_HOURS),
);

Given(
  'the agent of {string} reached the 5-hour limit, which resets in 3 hours',
  (world: TFlowWorld, title: string) => reaches(world, THREE_HOURS, world.work.called(title)),
);

Given(
  'that agent reached/reaches the 5-hour limit, which resets in {int} seconds',
  (world: TFlowWorld, seconds: number) => reaches(world, seconds),
);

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
