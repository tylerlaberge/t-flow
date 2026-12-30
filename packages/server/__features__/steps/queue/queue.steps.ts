import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';

/** The settings say so, which hold from a start. */
Given(
  'the human left room for only {int} agent(s) at once, and T-Flow restarted',
  async (world: TFlowWorld, limit: number) => {
    const { project, server } = await world.tFlow();
    await server.stop();
    const before = await project.home.read('settings.yaml');
    const after = before.replace(/^( {2}limit: )\d+$/m, `$1${limit}`);
    expect(after).not.toBe(before);
    await project.writeSettings(after);
    await server.start();
    const { api } = await world.tFlow();
    expect((await api.project()).agents.limit).toBe(limit);
  },
);

Then(
  'the work {string} is number {int} in the queue',
  async (world: TFlowWorld, title: string, position: number) => {
    const { api } = await world.tFlow();
    expect(await api.work(world.work.called(title))).toMatchObject({
      state: 'queued',
      queuePosition: position,
    });
  },
);

/** The work says so of itself: its agent was at it when T-Flow stopped. */
Then('the work says that it was taken up again after a restart', async (world: TFlowWorld) => {
  expect((await world.workNow()).resumed).toBe(true);
});

Then('the work does not say that it was taken up again', async (world: TFlowWorld) => {
  expect((await world.workNow()).resumed).toBe(false);
});
