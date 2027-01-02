import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { isAllThere, isReadAs, saysWhenPointedAt } from '../flows/flow-of-work';

// The flow that the head of the page names, which the work follows or followed.

const flowOf = async (world: TFlowWorld) => (await world.app()).work.flow;

/** It can be seen, and is all that the flow says in words. */
Then(
  'the head of the page has the name of the flow, {string}',
  async (world: TFlowWorld, name: string) => {
    const flow = await flowOf(world);
    await expect(flow).toBeVisible();
    await expect(flow).toHaveText(name);
  },
);

Given(
  'the flow in the head of the page, when pointed at, says {string}',
  async (world: TFlowWorld, words: string) => {
    await saysWhenPointedAt(await flowOf(world), words);
  },
);

Then(
  'a screen reader reads the flow in the head of the page as {string} and then {string}',
  async (world: TFlowWorld, icon: string, name: string) => {
    await isReadAs(await flowOf(world), icon, name);
  },
);

Then("no part of the flow's name is cut off in the head of the page", async (world: TFlowWorld) => {
  await isAllThere(await flowOf(world));
});
