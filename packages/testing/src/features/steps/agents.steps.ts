import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// "Its agent" and "that agent" are the agent of the work that was spoken of last.

Given('its agent handed/hands over {string}', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).handsOver({ title });
});

Given(
  'that agent asks {string}, to be answered with {string} or {string}',
  async (world: TFlowWorld, question: string, ...answers: string[]) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).asks(question, answers);
    expect(await world.workNow()).toMatchObject({ state: 'asking' });
  },
);

Given('that agent is paused', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.pause(world.work.id)).toMatchObject({ state: 'paused' });
});

Given('all agents are paused', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await api.pauseAll();
  const busy = (await api.listWork()).filter(({ state }) =>
    ['working', 'asking', 'queued'].includes(state),
  );
  expect(busy).toEqual([]);
});
