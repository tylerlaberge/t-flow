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

/** It has started, and does not end by itself. */
Given('that agent is running the command {string}', async (world: TFlowWorld, title: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).starts({ tool: 'Bash', title });
});

/** Numbered, so that each can be found: "Line 1 of 60." */
Given('that agent said {int} lines', async (world: TFlowWorld, count: number) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).saysLines(count);
});

Given('that agent fails with {string}', async (world: TFlowWorld, error: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).fails(error);
});

Given(
  'the agent of {string} said/says {string}',
  async (world: TFlowWorld, title: string, text: string) => {
    const { agents } = await world.tFlow();
    await agents.of({ id: world.work.called(title) }).says(text);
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
