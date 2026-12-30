import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expectWhollyInView } from '../window/in-view';
import { whollyInViewAt } from '../window/widths';

// The Handoff tab: what the agent handed over for the human to judge.

const handoffOf = async (world: TFlowWorld) => (await world.app()).work.handoff;

/** The line over the title. */
Then('the handoff is headed {string}', async (world: TFlowWorld, words: string) => {
  await expect((await handoffOf(world)).kicker).toHaveText(words);
});

Then('the title of the handoff is {string}', async (world: TFlowWorld, title: string) => {
  await expect((await handoffOf(world)).title).toHaveText(title);
});

// The agent's summary

Then('the summary has these headings:', async (world: TFlowWorld, table: DataTable) => {
  const { summary } = await handoffOf(world);
  await expect(summary.getByRole('heading')).toHaveText(table.raw().flat());
});

Then('the summary has {string} in bold', async (world: TFlowWorld, text: string) => {
  await expect((await handoffOf(world)).summary.locator('strong')).toHaveText(text);
});

Then('the summary has {string} as code', async (world: TFlowWorld, text: string) => {
  const { summary } = await handoffOf(world);
  await expect(summary.locator('code').filter({ hasText: text })).toBeVisible();
});

Then('the summary has a list of these:', async (world: TFlowWorld, table: DataTable) => {
  const { summary } = await handoffOf(world);
  await expect(summary.getByRole('listitem')).toHaveText(table.raw().flat());
});

/** Its columns, and then every row. */
Then('the summary has this table:', async (world: TFlowWorld, table: DataTable) => {
  const drawn = (await handoffOf(world)).summary.getByRole('table');
  const [columns = [], ...rows] = table.raw();
  await expect(drawn.getByRole('columnheader')).toHaveText(columns);
  await expect(drawn.getByRole('cell')).toHaveText(rows.flat());
});

Then('the summary says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await handoffOf(world)).summary).toContainText(words);
});

Then('the summary has no picture and no script in it', async (world: TFlowWorld) => {
  await expect((await handoffOf(world)).summary.locator('img, script')).toHaveCount(0);
});

Then('the summary is wholly in view', async (world: TFlowWorld) => {
  await expectWhollyInView((await handoffOf(world)).summary);
});

Then(
  'at the widths {string} the summary is wholly in view',
  async (world: TFlowWorld, widths: string) => {
    await whollyInViewAt(world, widths, (await handoffOf(world)).summary);
  },
);

// Its links and its files

Then(
  'the handoff has the link {string} to {string}, which opens in a tab of its own',
  async (world: TFlowWorld, label: string, address: string) => {
    const link = (await handoffOf(world)).link(label);
    await expect(link).toHaveAttribute('href', address);
    await expect(link).toHaveAttribute('target', '_blank');
  },
);

Then('the handoff has these files:', async (world: TFlowWorld, table: DataTable) => {
  const { files } = await handoffOf(world);
  await expect(files).toHaveCount(table.raw().length);
  await expect(files).toContainText(table.raw().flat());
});

When(
  'the human presses the file {string} of the handoff',
  async (world: TFlowWorld, name: string) => {
    const { files } = await handoffOf(world);
    await files.filter({ hasText: name }).getByRole('button').click();
  },
);

// When no gate is open

Then('the Handoff tab says that nothing waits on the human', async (world: TFlowWorld) => {
  await expect((await handoffOf(world)).nothingWaiting).toBeVisible();
});

/** In its last handoff, which stays there to be read. */
Then('the last handoff says each of these:', async (world: TFlowWorld, table: DataTable) => {
  const { lastHandoff } = await handoffOf(world);
  for (const [words = ''] of table.raw()) await expect(lastHandoff).toContainText(words);
});

Then('there is no last handoff to read', async (world: TFlowWorld) => {
  const { nothingWaiting, lastHandoff } = await handoffOf(world);
  await expect(nothingWaiting).toBeVisible();
  await expect(lastHandoff).toHaveCount(0);
});
