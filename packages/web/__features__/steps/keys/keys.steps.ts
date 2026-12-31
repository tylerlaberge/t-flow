import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { WorkTab } from '@t-flow/testing/ui/work-page';
import { type DataTable, Given, Then, When } from 'quickpickle';

// What the keys do, and what has the focus. One key alone is pressed with `the human presses the key`.

Given(
  'the human pressed/presses the keys {string}, one after the other',
  async (world: TFlowWorld, keys: string) => {
    const { page } = await world.app();
    for (const key of keys.split(' ')) await page.keyboard.press(key);
  },
);

// The sheet of keys

Given('the human opened the sheet of keys', async (world: TFlowWorld) => {
  const { page, keys } = await world.app();
  await page.keyboard.press('?');
  await expect(keys).toBeVisible();
});

/** All that it lists, in its order. */
Then('a sheet lists these keys:', async (world: TFlowWorld, table: DataTable) => {
  const { keys } = await world.app();
  await expect(keys).toBeVisible();
  const lines = table.hashes();
  await expect(keys.getByRole('definition')).toHaveText(
    lines.map(({ 'what they do': does = '' }) => does),
  );
  await expect(keys.getByRole('term')).toHaveText(
    lines.map(({ keys: of = '' }) => of.replaceAll(' ', '')),
  );
});

Then('the sheet of keys is shut', async (world: TFlowWorld) => {
  await expect((await world.app()).keys).toHaveCount(0);
});

// The focus

Then('the row {string} is in focus', async (world: TFlowWorld, title: string) => {
  await expect((await world.app()).board.row(title).title).toBeFocused();
});

/** A ring is a shadow in this design, and an outline too for who has the system draw its own colors. */
Then('the first link of the page is in focus, with a ring around it', async (world: TFlowWorld) => {
  const first = (await world.app()).page.getByRole('link').first();
  await expect(first).toBeFocused();
  await expect(first).not.toHaveCSS('outline-style', 'none');
  await expect(first).not.toHaveCSS('box-shadow', 'none');
});

const TABS: readonly WorkTab[] = ['Session', 'Handoff', 'Attachments', 'Details', 'History'];

async function pressOnTab(world: TFlowWorld, name: string, key: string): Promise<void> {
  const tab = await tabCalled(world, name);
  await expect(tab).toBeVisible();
  await tab.press(key);
}

async function tabCalled(world: TFlowWorld, name: string) {
  const tab = TABS.find((one) => one === name);
  if (tab === undefined) throw new Error(`The page of a piece of work has no tab "${name}".`);
  return (await world.app()).work.tab(tab);
}

When(
  'the human presses the arrow to the right on the tab {string}',
  async (world: TFlowWorld, name: string) => {
    await pressOnTab(world, name, 'ArrowRight');
  },
);

When(
  'the human presses the arrow to the left on the tab {string}',
  async (world: TFlowWorld, name: string) => {
    await pressOnTab(world, name, 'ArrowLeft');
  },
);

Then('the tab {string} is in focus', async (world: TFlowWorld, name: string) => {
  await expect(await tabCalled(world, name)).toBeFocused();
});

Then(
  'the box to write to the agent has {string} in it',
  async (world: TFlowWorld, text: string) => {
    await expect((await world.app()).work.session.composer).toHaveValue(text);
  },
);
