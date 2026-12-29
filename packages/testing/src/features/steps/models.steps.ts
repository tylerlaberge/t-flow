import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';

// The models that agents run with. Claude Code offers Opus 5.6, Sonnet 5.6, Haiku 5.5 and Opus 5.5 here, and
// picks Opus 5.6 by itself.

Given('the settings name the model {string}', (world: TFlowWorld, agentModel: string) => {
  world.startsWith({ agentModel });
});

Given(
  'an agent at work on {string}, with the model {string}',
  async (world: TFlowWorld, title: string, model: string) => {
    const { works } = await world.tFlow();
    const work = await works.add(title, { model });
    expect(work).toMatchObject({ title, state: 'working', model: { asked: model } });
    world.work.add(work);
  },
);

Given(
  'work {string} with the model {string} that waits in the queue',
  async (world: TFlowWorld, title: string, model: string) => {
    const { works } = await world.tFlow();
    const work = await works.add(title, { model });
    expect(work).toMatchObject({ title, state: 'queued', model: { asked: model } });
    world.work.add(work);
  },
);

/** By its exact id. It may be another than the one that was asked for. */
Given('its agent says/said that it runs with {string}', async (world: TFlowWorld, id: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).runsWith(id);
});
