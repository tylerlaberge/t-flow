import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// What a page says and offers where there is no flow, or no work yet.

const mainOf = async (world: TFlowWorld) => (await world.app()).page.getByRole('main');

Given('the human is on the board, which has no flows', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.openBoard();
  await expect(app.board.noFlowsHeading).toBeVisible();
});

/** The draft of the flow that Claude will write, once the human has described one. */
Given('the human has that flow in the Add a flow form', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.board.emptyAddFlow.click();
  await app.addFlow.describe('A bug fix. I look the fix over.');
  await expect(app.addFlow.draft).toBeVisible();
});

When('the human presses {string} on the page', async (world: TFlowWorld, button: string) => {
  await (await mainOf(world)).getByRole('button', { name: button, exact: true }).click();
});

Then('the page has the heading {string}', async (world: TFlowWorld, heading: string) => {
  const main = await mainOf(world);
  await expect(main.getByRole('heading', { name: heading, exact: true })).toBeVisible();
});

Then('the page has no heading {string}', async (world: TFlowWorld, heading: string) => {
  const main = await mainOf(world);
  await expect(main.getByRole('heading', { name: heading, exact: true })).toHaveCount(0);
});

Then('the page says {string}', async (world: TFlowWorld, words: string) => {
  await expect(await mainOf(world)).toContainText(words);
});

Then('the page has the button {string}', async (world: TFlowWorld, button: string) => {
  const main = await mainOf(world);
  await expect(main.getByRole('button', { name: button, exact: true })).toBeVisible();
});

Then('the button {string} of the top bar is off', async (world: TFlowWorld, button: string) => {
  await expect((await world.app()).topBarButton(button)).toBeDisabled();
});

Then('the button {string} of the top bar is on', async (world: TFlowWorld, button: string) => {
  await expect((await world.app()).topBarButton(button)).toBeEnabled();
});

/** It has not opened by the time that the app has drawn itself twice more. */
Then('the Add work form stays shut', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.page.evaluate(
    () => new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn))),
  );
  await expect(app.addWork.dialog).toHaveCount(0);
});

Then('the board draws no default flow', async (world: TFlowWorld) => {
  await expect((await world.app()).board.defaultFlow).toHaveCount(0);
});

Then(
  'the board draws the default flow {string}, of {string}',
  async (world: TFlowWorld, flow: string, shape: string) => {
    const { defaultFlow } = (await world.app()).board;
    await expect(defaultFlow).toContainText(flow);
    await expect(defaultFlow).toContainText(shape);
  },
);

/** Every check, in its order. */
Then(
  'the board shows these checks, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    await expect((await world.app()).board.startupChecks).toHaveText(table.raw().flat());
  },
);
