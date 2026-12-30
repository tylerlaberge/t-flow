import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

Given(
  'a window that is {int} wide and {int} high',
  (world: TFlowWorld, width: number, height: number) => {
    world.opensIn({ width, height });
  },
);

Given('the human is on the board', async (world: TFlowWorld) => {
  await (await world.app()).openBoard();
});

Given('the human is on the page of {string}', async (world: TFlowWorld, title: string) => {
  await (await world.app()).openWork({ id: world.work.called(title) });
});

When('the human opens the board', async (world: TFlowWorld) => {
  await (await world.app()).openBoard();
});

When('the human opens the Flows view', async (world: TFlowWorld) => {
  await (await world.app()).openFlows();
});

Then('the page does not scroll sideways', async (world: TFlowWorld) => {
  expect(await (await world.app()).scrollsSideways()).toBe(false);
});
