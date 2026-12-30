import type { Step } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Drafts } from '../adding-a-flow/drafts.js';

// A flow that Claude itself writes. It words one anew each time, so the steps look at its shape.

const stepsOfTheDraft = (world: TFlowWorld): Step[] =>
  world.its(Drafts).draft.flow.stages.flatMap((stage) => stage.steps);

Given(
  'the human described/describes a flow to the real Claude:',
  async (world: TFlowWorld, description: DocString) => {
    await world.its(Drafts).describe(`${description}`);
  },
);

When('the human adds what the real Claude wrote to the flows', async (world: TFlowWorld) => {
  await world.its(Drafts).add();
});

Then("the draft has at least {int} steps of the agent's", (world: TFlowWorld, count: number) => {
  const own = stepsOfTheDraft(world).filter((step) => step.by === 'agent');
  expect(own.length).toBeGreaterThanOrEqual(count);
});

Then("the last step of the draft is the human's", (world: TFlowWorld) => {
  expect(stepsOfTheDraft(world).at(-1)?.by).toBe('human');
});

Then("each step of the agent's in the draft says what to do", (world: TFlowWorld) => {
  const own = stepsOfTheDraft(world).filter((step) => step.by === 'agent');
  expect(own.filter((step) => step.guidance.trim() === '')).toEqual([]);
});

Then(
  'T-Flow has that flow, and finds nothing wrong with the flows file',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const { flows, problem } = await api.flows();
    expect(problem).toBeNull();
    expect(flows.map((flow) => flow.id)).toContain(world.its(Drafts).added.id);
  },
);

Then('that flow takes a description', (world: TFlowWorld) => {
  expect(world.its(Drafts).added.input).toBe('description');
});
