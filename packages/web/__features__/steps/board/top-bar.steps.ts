import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';

When('points at the top bar', async (world: TFlowWorld) => {
  await (await world.app()).wordmark.hover();
});

When('the human presses {string}', async (world: TFlowWorld, button: string) => {
  await (await world.app()).topBarButton(button).click();
});

Then('the top bar has the button {string}', async (world: TFlowWorld, button: string) => {
  await expect((await world.app()).topBarButton(button)).toBeVisible();
});

Then('the top bar has no button {string}', async (world: TFlowWorld, button: string) => {
  await expect((await world.app()).topBarButton(button)).toBeHidden();
});

Then('the top bar counts {string} agents', async (world: TFlowWorld, count: string) => {
  await expect((await world.app()).agentsMeter).toHaveText(count);
});

Then('the pill in the top bar says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await world.app()).attention).toHaveText(words);
});

Then(
  'the button {string} is described as {string}',
  async (world: TFlowWorld, button: string, description: string) => {
    const app = await world.app();
    await expect(app.topBarButton(button)).toHaveAccessibleDescription(description);
  },
);

Then('each of these buttons is wholly in view:', async (world: TFlowWorld, table: DataTable) => {
  const app = await world.app();
  for (const [button = ''] of table.raw()) {
    await expect(app.topBarButton(button)).toBeInViewport({ ratio: 1 });
  }
});
