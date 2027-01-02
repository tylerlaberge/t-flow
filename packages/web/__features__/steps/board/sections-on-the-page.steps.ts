import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';

// The sections of the board on the page, and what moves work from one to another.

Given('work {string} that was finished', async (world: TFlowWorld, title: string) => {
  const { works } = await world.tFlow();
  const work = await works.finish(await works.add(title));
  expectThat(work).toMatchObject({ title, state: 'done' });
  world.work.add(work);
});

/** The one that was spoken of last, whatever its flow asks of its agent and of the human. */
Given('the work was finished', async (world: TFlowWorld) => {
  const { works } = await world.tFlow();
  expectThat(await works.finish(world.work)).toMatchObject({ state: 'done' });
});

When('the work {string} is added', async (world: TFlowWorld, title: string) => {
  const { works } = await world.tFlow();
  world.work.add(await works.add(title));
});

When('the work is approved', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await api.approve(world.work.id);
});

/** Every section there is, by its heading, with how many rows it says it has. */
Then('the board has these sections, from the top:', async (world: TFlowWorld, table: DataTable) => {
  const { page } = await world.app();
  const headings = page.getByRole('main').getByRole('heading', { level: 2 });
  await expect(headings).toHaveText(table.raw().map(([name, count]) => `${name} ${count}`));
});

Then('no row is to be seen under {string}', async (world: TFlowWorld, name: string) => {
  const section = (await world.app()).board.section(name);
  await expect(section).toBeVisible();
  await expect(section.getByRole('article')).toHaveCount(0);
});

// What was finished on an earlier day

const A_DAY = 24 * 60 * 60 * 1000;

/** The day after the scenario runs, by the clock of the browser. */
Given('the human opened the board on the day after', async (world: TFlowWorld) => {
  const app = await world.app();
  await app.page.clock.setFixedTime(new Date(Date.now() + A_DAY));
  await app.openBoard();
});

When('the human presses "show all" beside "Done today"', async (world: TFlowWorld) => {
  const { showEarlier } = (await world.app()).board;
  await expect(showEarlier).toBeVisible();
  await showEarlier.click();
});
