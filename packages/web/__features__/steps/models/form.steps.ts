import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The list of models in the Add work form.

const formOf = async (world: TFlowWorld) => (await world.app()).addWork;

/** Said before the app is open, which asks for the models then. */
Given('Claude Code did not say which models there are', async (world: TFlowWorld) => {
  const { page } = await world.app();
  await page.route('**/api/models', (route) =>
    route.fulfill({ json: { default: null, models: [] } }),
  );
});

When('the human picks/picked the model {string}', async (world: TFlowWorld, name: string) => {
  await (await formOf(world)).model.selectOption(name);
});

/** All of them, the one that stands for picking none first. */
Then('the form offers these models:', async (world: TFlowWorld, table: DataTable) => {
  await expect((await formOf(world)).models).toHaveText(table.raw().flat());
});

Then('the model that is picked is {string}', async (world: TFlowWorld, words: string) => {
  await expect((await formOf(world)).pickedModel).toHaveText(words);
});

/** The human waits for the form to shut, which says that the work was added. */
Given('the human started the work, and opened the form again', async (world: TFlowWorld) => {
  const { addWork, addWorkButton } = await world.app();
  await addWork.start.click();
  await expect(addWork.dialog).toBeHidden();
  await addWorkButton.click();
  await expect(addWork.dialog).toBeVisible();
});

// What the work got of it

/** By its exact id, as T-Flow keeps it. The work is the only one there is. */
Then(
  'the human asked for the model {string} for that work',
  async (world: TFlowWorld, id: string) => {
    const { works } = await world.tFlow();
    const work = await works.theOnly();
    expect(work.model).toMatchObject({ asked: id, askedBy: 'you' });
  },
);

Then('nobody asked for a model for that work', async (world: TFlowWorld) => {
  const { works } = await world.tFlow();
  const work = await works.theOnly();
  expect(work.model).toMatchObject({ asked: null, askedBy: null });
});
