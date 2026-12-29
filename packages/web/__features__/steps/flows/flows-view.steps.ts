import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The Flows view: each flow drawn and in a table, and the flows file.

const viewOf = async (world: TFlowWorld) => (await world.app()).flows;

When('the human follows "Flows" in the top bar', async (world: TFlowWorld) => {
  await (await world.app()).viewLink('Flows').click();
});

Then(
  'the page has the address {string}, the title {string} and the heading {string}',
  async (world: TFlowWorld, address: string, title: string, heading: string) => {
    const { page } = await world.app();
    await expect.poll(() => new URL(page.url()).pathname).toBe(address);
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  },
);

Then('the top bar marks "Flows" as the view that is open', async (world: TFlowWorld) => {
  const app = await world.app();
  await expect(app.viewLink('Flows')).toHaveAttribute('aria-current', 'page');
  await expect(app.viewLink('Board')).not.toHaveAttribute('aria-current', 'page');
});

/** Read once these are there, so that what changes after it comes without a reload. */
Given(
  'the human has the flows {string}, {string} and {string} before them',
  async (world: TFlowWorld, ...names: string[]) => {
    const app = await world.app();
    await app.openFlows();
    await expect(app.flows.names).toHaveText(names);
  },
);

Then(
  'the Flows view does not say {string} of the flow {string}',
  async (world: TFlowWorld, words: string, name: string) => {
    const flow = (await viewOf(world)).flow(name);
    await expect(flow).toBeVisible();
    await expect(flow).not.toContainText(words);
  },
);

// The drawing

Then(
  'the drawing of the flow {string} is named {string}',
  async (world: TFlowWorld, flow: string, name: string) => {
    await expect((await viewOf(world)).timeline(flow).all).toHaveAccessibleName(name);
  },
);

Then(
  'the drawing of the flow {string} has these stages, in this order:',
  async (world: TFlowWorld, flow: string, table: DataTable) => {
    await expect((await viewOf(world)).timeline(flow).stageNames).toHaveText(table.raw().flat());
  },
);

/** Every step, by the words that stand for it where it cannot be seen. */
Then(
  'the drawing of the flow {string} has these steps, in this order:',
  async (world: TFlowWorld, flow: string, table: DataTable) => {
    const { nodes } = (await viewOf(world)).timeline(flow);
    const names = table.raw().flat();
    await expect(nodes).toHaveCount(names.length);
    for (const [at, name] of names.entries()) {
      await expect(nodes.nth(at)).toHaveAccessibleName(name);
    }
  },
);

Then(
  'the drawing of the flow {string} has {int} steps',
  async (world: TFlowWorld, flow: string, count: number) => {
    await expect((await viewOf(world)).timeline(flow).nodes).toHaveCount(count);
  },
);

// The table

/** All of the table, its header first. A stage stands in the row of its first step alone. */
Then(
  'the table of the flow {string} is this:',
  async (world: TFlowWorld, flow: string, table: DataTable) => {
    const view = await viewOf(world);
    await expect(view.flow(flow)).toBeVisible();
    expect(await view.table(flow)).toEqual(table.raw());
  },
);

Then(
  'the row of the step {string}, of the flow {string}, says {string}',
  async (world: TFlowWorld, step: string, flow: string, words: string) => {
    await expect((await viewOf(world)).step(flow, step)).toContainText(words);
  },
);

// The flows file

Then('the Flows view says {string} of the flows file', async (world: TFlowWorld, words: string) => {
  await expect((await viewOf(world)).file).toContainText(words);
});

Given('the human lets the page use the clipboard', async (world: TFlowWorld) => {
  const { page } = await world.app();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
});

When('the human presses "Copy path" on the Flows view', async (world: TFlowWorld) => {
  await (await viewOf(world)).copyPath.click();
});

Then('the clipboard has the path of the flows file on the disk', async (world: TFlowWorld) => {
  const app = await world.app();
  const { project } = await world.tFlow();
  await expect.poll(() => app.clipboard()).toBe(project.flowsPath);
});

Then(
  'the Flows view tells of a problem, in these words:',
  async (world: TFlowWorld, table: DataTable) => {
    const { problem } = await viewOf(world);
    for (const [words = ''] of table.raw()) await expect(problem).toContainText(words);
  },
);
