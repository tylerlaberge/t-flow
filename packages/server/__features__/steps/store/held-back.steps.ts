import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, When } from 'quickpickle';
import { expect } from 'vitest';
import { HeldBack } from './held-back.js';

// Messages that wait though the agent could read them, as an earlier T-Flow left them.

Given(
  'the message {string} waits, though nothing keeps the agent from it',
  async (world: TFlowWorld, text: string) => {
    await world.its(HeldBack).message(text);
    const { api } = await world.tFlow();
    const { queued } = await api.session(world.work.id);
    expect(queued.map((message) => message.text)).toEqual([text]);
  },
);

/** That one is stopped, what it had written of the work is put on the disk, and this one starts there. */
When(
  "T-Flow is updated from one that took {string} for the agent's own, and held back {string}",
  async (world: TFlowWorld, call: string, text: string) => {
    const { server } = await world.tFlow();
    await server.stop();
    await world.its(HeldBack).forTheCall(call);
    await world.its(HeldBack).message(text);
    await server.start();
    expect(server.running).toBe(true);
  },
);
