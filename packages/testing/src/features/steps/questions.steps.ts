import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// What an agent asked before the scenario begins, and what the human said to it.

Given('the agent of {string} asked/asks a question', async (world: TFlowWorld, title: string) => {
  const { api, agents } = await world.tFlow();
  const id = world.work.called(title);
  await agents.of({ id }).asks('Which key?', ['KMS', 'Vault']);
  expect(await api.work(id)).toMatchObject({ state: 'asking' });
});

Given('the human answered with the option {string}', async (world: TFlowWorld, option: string) => {
  const { api } = await world.tFlow();
  await api.answer(world.work.id, { option });
  expect((await api.work(world.work.id)).question).toBeNull();
});

/** It ended its turn before its step was done, and so waits for a word of the human's. */
Given(
  'that agent said/says {string}, and stopped/stops',
  async (world: TFlowWorld, text: string) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).says(text);
    await agents.of(world.work).stops();
    expect(await world.workNow()).toMatchObject({ state: 'asking', question: { kind: 'reply' } });
  },
);
