import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The list that the pill in the top bar opens, the N key, and the icon of the tab.

Given('the human pressed/presses the pill in the top bar', async (world: TFlowWorld) => {
  await (await world.app()).attention.click();
});

/** All of the list. Each line ends with its clock: `00:12`. */
Then(
  'a list says what waits, from the top, each with how long it has:',
  async (world: TFlowWorld, table: DataTable) => {
    const lines = table.rows().map((words) => new RegExp(`^${words.join('')}\\d\\d:\\d\\d$`));
    await expect((await world.app()).waitingList.getByRole('link')).toHaveText(lines);
  },
);

When(
  'the human picks {string} from the list of what waits',
  async (world: TFlowWorld, title: string) => {
    const { waitingList } = await world.app();
    await waitingList.getByRole('link').filter({ hasText: title }).click();
  },
);

Then('the list of what waits is shut', async (world: TFlowWorld) => {
  await expect((await world.app()).waitingList).toHaveCount(0);
});

/** The key was handled by the time that it was let go: whatever it opens, the address says at once. */
Then('the human is still on the board', async (world: TFlowWorld) => {
  const { page, board } = await world.app();
  expect(new URL(page.url()).pathname).toBe('/');
  await expect(board.section('In flight')).toBeVisible();
});

Then('the human is still on the page of the work', async (world: TFlowWorld) => {
  const { page, work } = await world.app();
  expect(new URL(page.url()).pathname).toBe(`/work/${world.work.id}`);
  await expect(work.title).toHaveText((await world.workNow()).title);
});

const iconOf = async (world: TFlowWorld) => {
  const app = await world.app();
  return () => app.favicon();
};

Then('the icon of the tab has a mark', async (world: TFlowWorld) => {
  await expect.poll(await iconOf(world)).toBe('/favicon-attn.svg');
});

Then('the icon of the tab has no mark', async (world: TFlowWorld) => {
  await expect.poll(await iconOf(world)).toBe('/favicon.svg');
});
