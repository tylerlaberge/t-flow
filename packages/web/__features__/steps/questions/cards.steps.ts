import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The card of what an agent asks, a question or a permission, where it asked it in the session. Once it is
// answered a line stands there, which opens to what was asked.

const session = async (world: TFlowWorld) => (await world.app()).work.session;

/** There is one at most, since an agent waits for its answer. */
async function openCard(world: TFlowWorld): Promise<Locator> {
  const { question, permission } = await session(world);
  return question.or(permission);
}

Then(
  'the session has the card of the question {string}',
  async (world: TFlowWorld, text: string) => {
    await expect((await session(world)).question.getByText(text, { exact: true })).toBeVisible();
  },
);

Then('the card says {string}', async (world: TFlowWorld, words: string) => {
  await expect((await openCard(world)).getByText(words)).toBeVisible();
});

Then('the card has these buttons, and no other:', async (world: TFlowWorld, table: DataTable) => {
  await expect((await openCard(world)).getByRole('button')).toHaveText(table.raw().flat());
});

Then('the card is in view', async (world: TFlowWorld) => {
  await expect(await openCard(world)).toBeInViewport();
});

Given('the human pressed/presses {string} on the card', async (world: TFlowWorld, name: string) => {
  await (await openCard(world)).getByRole('button', { name, exact: true }).click();
});

/** The number is that of the answer, counted from the first. A key pressed before the card is there does nothing. */
When('the human picks an answer with the key {string}', async (world: TFlowWorld, key: string) => {
  await expect(await openCard(world)).toBeVisible();
  await (await world.app()).page.keyboard.press(key);
});

Then(
  'in place of the card a line says that the human answered {string}',
  async (world: TFlowWorld, answer: string) => {
    await expect((await session(world)).answered(answer)).toBeVisible();
    await expect(await openCard(world)).toBeHidden();
  },
);

When(
  'the human opens the line that says that they answered {string}',
  async (world: TFlowWorld, answer: string) => {
    await (await session(world)).answered(answer).click();
  },
);

// On the board

Then(
  '{string} has the row {string}, which tells {string}',
  async (world: TFlowWorld, section: string, title: string, words: string) => {
    const { row } = (await world.app()).board.rowIn(section, title);
    await expect(row.getByText(words)).toBeVisible();
  },
);

When(
  'the human follows the link {string} on the row {string}',
  async (world: TFlowWorld, link: string, title: string) => {
    await (await world.app()).board.row(title).open(link).click();
  },
);
