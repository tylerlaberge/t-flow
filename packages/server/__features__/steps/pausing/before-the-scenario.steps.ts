import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given } from 'quickpickle';
import { expect } from 'vitest';

// What the human did to the agent of a piece of work before the scenario begins. "The work" is the one that
// was spoken of last, whether an agent is at it or it waits for one.

Given('the human paused the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.pause(world.work.id)).toMatchObject({ state: 'paused' });
});

Given('the human paused the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  expect(await api.pause(world.work.called(title))).toMatchObject({ state: 'paused' });
});

/** It works at once, or waits for a place. */
Given('the human resumed the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.resume(world.work.id)).state).not.toBe('paused');
});

Given('the human started the work now', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.startNow(world.work.id)).toMatchObject({ state: 'working' });
});

Given('the human interrupted the agent', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.interrupt(world.work.id)).toMatchObject({ state: 'asking' });
});
