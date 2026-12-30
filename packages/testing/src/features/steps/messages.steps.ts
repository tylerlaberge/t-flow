import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// What the human writes to the agent of a piece of work, and what the agent has read of it.

/** An agent reads a message at once unless it is in the middle of something. */
Given(
  'the human wrote {string} to the agent, which read it',
  async (world: TFlowWorld, text: string) => {
    const { api } = await world.tFlow();
    expect(await api.say(world.work.id, text)).toMatchObject({ state: 'delivered' });
  },
);

/** Its agent is in the middle of something, or is not at work now. */
Given(
  'the human wrote {string} to the agent, which cannot read it yet',
  async (world: TFlowWorld, text: string) => {
    const { api } = await world.tFlow();
    expect(await api.say(world.work.id, text)).toMatchObject({ state: 'queued' });
  },
);

Then(
  'its agent has read these messages of the human:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    expect(await agents.of(world.work).heard()).toEqual(table.raw().flat());
  },
);

Then('its agent has read no message', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  expect(await agents.of(world.work).heard()).toEqual([]);
});
