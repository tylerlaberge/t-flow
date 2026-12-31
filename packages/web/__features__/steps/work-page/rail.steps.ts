import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { colorCalled } from '../board/colors';

// The list of all work beside the one that is open: the board, folded.

/** Each section by its name and its count, and no other. */
Given('the list of all work has these sections:', async (world: TFlowWorld, table: DataTable) => {
  const { rail } = (await world.app()).work;
  const counts = rail.getByText(/^\d\d$/);
  await expect(counts).toHaveText(table.raw().map(([, count = '']) => count));
  for (const section of table.raw()) await expect(rail).toContainText(section.join(' '));
});

/**
 * All of its work: the title of each, the step or the thing to do that stands under it, and "yes" for the one
 * that is marked as open.
 */
Then('the list of all work is, from the top:', async (world: TFlowWorld, table: DataTable) => {
  const { rail } = (await world.app()).work;
  const items = rail.locator('a[href*="/work/"]');
  await expect(items).toHaveCount(table.rows().length);
  for (const [at, { title = '', says = '', open = '' }] of table.hashes().entries()) {
    const item = items.nth(at);
    await expect(item).toHaveAccessibleName(new RegExp(`^${title} ${says} `));
    if (open === 'yes') await expect(item).toHaveAttribute('aria-current', 'page');
    else await expect(item).not.toHaveAttribute('aria-current');
  }
});

/** What stands under each title is in that color. */
Then(
  'the list of all work says these in these colors:',
  async (world: TFlowWorld, table: DataTable) => {
    const { work } = await world.app();
    for (const { title = '', says = '', color = '' } of table.hashes()) {
      const words = work.railItem(title).getByText(says, { exact: true });
      await expect(words).toHaveCSS('color', colorCalled(color));
    }
  },
);

When(
  'the human picks {string} in the list of all work',
  async (world: TFlowWorld, name: string) => {
    await (await world.app()).work.railItem(name).click();
  },
);

Then(
  'the address of the page is that of the work {string}',
  async (world: TFlowWorld, title: string) => {
    const id = world.work.called(title);
    await expect((await world.app()).page).toHaveURL(new RegExp(`/work/${id}(\\?|$)`));
  },
);

Then('the board is open, with the row {string}', async (world: TFlowWorld, title: string) => {
  const { board, page } = await world.app();
  await expect(board.row(title).row).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
});

Then('the board is open, and says {string}', async (world: TFlowWorld, heading: string) => {
  const { page } = await world.app();
  await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
});
