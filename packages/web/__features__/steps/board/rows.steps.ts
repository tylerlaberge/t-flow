import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';

const rowOf = async (world: TFlowWorld, title: string) => (await world.app()).board.row(title);

When(
  'the human presses {string} on the row {string}',
  async (world: TFlowWorld, button: string, title: string) => {
    await (await rowOf(world, title)).action(button).click();
  },
);

Then('the row {string} says {string}', async (world: TFlowWorld, title: string, word: string) => {
  await expect((await rowOf(world, title)).turn(word)).toBeVisible();
});

Then(
  'on the board, the row {string} says {string}',
  async (world: TFlowWorld, title: string, word: string) => {
    await (await world.app()).openBoard();
    await expect((await rowOf(world, title)).turn(word)).toBeVisible();
  },
);

Then(
  '{string} has the row {string}, which says {string}',
  async (world: TFlowWorld, section: string, title: string, word: string) => {
    const { board } = await world.app();
    await expect(board.rowIn(section, title).turn(word)).toBeVisible();
  },
);

/** To be seen as the row stands: some buttons are drawn only while the pointer is on their row. */
Then(
  'the row {string} shows the button {string}',
  async (world: TFlowWorld, title: string, button: string) => {
    const row = await rowOf(world, title);
    await expect.poll(() => row.shows(button)).toBe(true);
  },
);

/** There, whether or not it is drawn before the pointer is on the row. */
Then(
  'the row {string} has the button {string}',
  async (world: TFlowWorld, title: string, button: string) => {
    await expect((await rowOf(world, title)).action(button)).toBeAttached();
  },
);

Then(
  'the row {string} has no button {string}',
  async (world: TFlowWorld, title: string, button: string) => {
    const row = await rowOf(world, title);
    await expect(row.row).toBeVisible();
    await expect(row.action(button)).toHaveCount(0);
  },
);

Then(
  'the row {string} has the link {string}',
  async (world: TFlowWorld, title: string, link: string) => {
    await expect((await rowOf(world, title)).open(link)).toBeVisible();
  },
);
