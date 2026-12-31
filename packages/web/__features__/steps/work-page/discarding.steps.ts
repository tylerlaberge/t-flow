import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// Stopping work and discarding it, and an address that names no work.

Given('the human picked/picks {string} under "More"', async (world: TFlowWorld, name: string) => {
  const { work } = await world.app();
  await work.more.click();
  await work.menuItem(name).click();
});

When('the human opens the menu "More" of the work', async (world: TFlowWorld) => {
  await (await world.app()).work.more.click();
});

const questionOf = async (world: TFlowWorld) => (await world.app()).page.getByRole('alertdialog');

Then('the human is asked {string}', async (world: TFlowWorld, question: string) => {
  await expect(await questionOf(world)).toHaveAccessibleName(question);
});

Then('the question says each of these:', async (world: TFlowWorld, table: DataTable) => {
  const question = await questionOf(world);
  for (const [words = ''] of table.raw()) await expect(question).toContainText(words);
});

When('the human answers that question with {string}', async (world: TFlowWorld, answer: string) => {
  await (await questionOf(world)).getByRole('button', { name: answer, exact: true }).click();
});

Then('the question is gone', async (world: TFlowWorld) => {
  await expect(await questionOf(world)).toHaveCount(0);
});

When('the work is discarded', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await api.removeWork(world.work.id);
});

When('the human opens the page of work that does not exist', async (world: TFlowWorld) => {
  await (await world.app()).openWork({ id: 'no-such-work' });
});

When('the human follows the link {string}', async (world: TFlowWorld, name: string) => {
  await (await world.app()).page.getByRole('link', { name, exact: true }).click();
});
