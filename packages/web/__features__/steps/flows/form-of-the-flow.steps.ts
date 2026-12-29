import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';

// What the Add work form asks for, by the flow that is picked in it.

const formOf = async (world: TFlowWorld) => (await world.app()).addWork;

Then('the flow {string} is picked in the form', async (world: TFlowWorld, flow: string) => {
  await expect((await formOf(world)).flow(flow)).toBeChecked();
});

Then('the form has the box "Link", and none to describe the work in', async (world: TFlowWorld) => {
  const form = await formOf(world);
  await expect(form.link).toBeVisible();
  await expect(form.description).toHaveCount(0);
});

Then('the form has the box "Describe the work", and none for a link', async (world: TFlowWorld) => {
  const form = await formOf(world);
  await expect(form.description).toBeVisible();
  await expect(form.link).toHaveCount(0);
});

Then(
  'the form says of the flow {string} that it {string}',
  async (world: TFlowWorld, flow: string, words: string) => {
    await expect((await formOf(world)).flow(flow)).toContainText(words);
  },
);

Then('the form has none of these buttons:', async (world: TFlowWorld, table: DataTable) => {
  const { dialog } = await formOf(world);
  await expect(dialog).toBeVisible();
  for (const [name = ''] of table.raw()) {
    await expect(dialog.getByRole('button', { name })).toHaveCount(0);
  }
});

Then(
  'the box "Describe the work" of the form says {string}',
  async (world: TFlowWorld, words: string) => {
    await expect((await formOf(world)).description).toHaveValue(words);
  },
);

/** The only work there is, with its row on the board. */
Then(
  'the board has the row {string}, of work from the link {string}',
  async (world: TFlowWorld, title: string, url: string) => {
    await expect((await world.app()).board.row(title).row).toBeVisible();
    const { works } = await world.tFlow();
    expect(await works.theOnly()).toMatchObject({ title, source: { kind: 'link', url } });
  },
);

Then(
  'the board has the row {string}, of work that was described',
  async (world: TFlowWorld, title: string) => {
    await expect((await world.app()).board.row(title).row).toBeVisible();
    const { works } = await world.tFlow();
    expect(await works.theOnly()).toMatchObject({ title, source: { kind: 'described' } });
  },
);
