import { expect } from '@playwright/test';
import type { ServerError } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { timeOf, timeOfDay, timeOfDayExactly } from '../../../src/stores/time/spans';
import { colorCalled } from '../board/colors';
import { clipboardHas, onlyErrorOf } from './kept';

// The errors of T-Flow as the app has them: their count in the status bar, and the list that it opens. "The
// error" is the only one in the list.

const listOf = async (world: TFlowWorld) => (await world.app()).errors;

// The count

/** Said once the bar has what T-Flow says of itself, and with that what went wrong in it. */
Then('the status bar says nothing of errors', async (world: TFlowWorld) => {
  const app = await world.app();
  await expect(app.agentsMeter).toBeVisible();
  await expect(app.statusBar).not.toContainText(/error/i);
});

Then(
  'the status bar says {string} in {}',
  async (world: TFlowWorld, words: string, color: string) => {
    const { errorCount } = await world.app();
    await expect(errorCount).toHaveAccessibleName(words);
    await expect(errorCount).toHaveCSS('color', colorCalled(color));
  },
);

// Opening it, and shutting it

async function open(world: TFlowWorld): Promise<void> {
  const { errorCount, errors } = await world.app();
  await expect(errorCount).toBeVisible();
  await errorCount.click();
  await expect(errors.dialog).toBeVisible();
}

Given('the human opens/opened the list of errors', open);

Given('the human opened the list of errors, and shut it', async (world: TFlowWorld) => {
  await open(world);
  const { dialog, close } = await listOf(world);
  await close.click();
  await expect(dialog).toBeHidden();
});

When('the human presses "Close" in the list of errors', async (world: TFlowWorld) => {
  await (await listOf(world)).close.click();
});

When('the human clicks beside the list of errors', async (world: TFlowWorld) => {
  await (await world.app()).page.mouse.click(5, 5);
});

Then('the list of errors is shut', async (world: TFlowWorld) => {
  await expect((await listOf(world)).dialog).toBeHidden();
});

// What it says

Then(
  'the list says that these errors are all since T-Flow was started, and at what time that was',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const since = timeOfDay(timeOf((await api.project()).startedAt));
    await expect((await listOf(world)).dialog).toContainText(
      `What went wrong in T-Flow since it started at ${since}, newest first.`,
    );
  },
);

/** All of them. The time is to the second, and the one that T-Flow keeps. */
Then(
  'the list has these errors, in this order, each with the time at which it happened:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api } = await world.tFlow();
    const { rows } = await listOf(world);
    const { errors } = await api.errors();
    expectThat(errors).toHaveLength(table.hashes().length);
    await expect(rows).toHaveCount(errors.length);
    for (const [at, row] of table.hashes().entries()) {
      await expect(rows.nth(at)).toContainText(row['what T-Flow could not do'] ?? '');
      await expect(rows.nth(at)).toContainText(row.why ?? '');
      await expect(rows.nth(at)).toContainText(timeOfDayExactly(timeOf(errors[at]?.at ?? '')));
    }
  },
);

Then('the list has {int} error(s)', async (world: TFlowWorld, count: number) => {
  await expect((await listOf(world)).rows).toHaveCount(count);
});

Then('the newest of them has the words {string}', async (world: TFlowWorld, words: string) => {
  await expect((await listOf(world)).rows.first()).toContainText(words);
});

Then(
  'the list says that {int} older errors are not kept any more',
  async (world: TFlowWorld, count: number) => {
    await expect((await listOf(world)).dialog).toContainText(
      `${count} older errors are not kept any more.`,
    );
  },
);

// One error

const theError = async (world: TFlowWorld) => {
  const list = await listOf(world);
  await expect(list.rows).toHaveCount(1);
  return list.saying('');
};

When('the human presses "Details" on the error', async (world: TFlowWorld) => {
  await (await theError(world)).detailsButton.click();
});

When('the human presses "Copy" on the error', async (world: TFlowWorld) => {
  await (await theError(world)).copy.click();
});

When(
  'the human follows the link {string} of the error',
  async (world: TFlowWorld, name: string) => {
    const { row } = await theError(world);
    await row.getByRole('link', { name, exact: true }).click();
  },
);

Then('the error says {string}, and has no link', async (world: TFlowWorld, words: string) => {
  const { row, work } = await theError(world);
  await expect(row).toContainText(words);
  await expect(work).toHaveCount(0);
});

Given('the details of the error are not in view', async (world: TFlowWorld) => {
  const { detailsButton, details } = await theError(world);
  await expect(detailsButton).toHaveAttribute('aria-expanded', 'false');
  await expect(details).toBeHidden();
});

const showsDetails = async (world: TFlowWorld, words: string | null) => {
  const { detailsButton, details } = await theError(world);
  await expect(detailsButton).toHaveAttribute('aria-expanded', 'true');
  await expect(details).toBeVisible();
  await expect.poll(() => details.textContent()).toBe(words);
};

Then('the details of the error are in view, as T-Flow keeps them', async (world: TFlowWorld) => {
  await showsDetails(world, (await onlyErrorOf(world)).details);
});

Then('the details of the error say just this: {string}', showsDetails);

Then(
  'the clipboard has {string}, and under it the details that T-Flow keeps of it',
  async (world: TFlowWorld, message: string) => {
    await clipboardHas(world, `${message}\n${(await onlyErrorOf(world)).details}`);
  },
);

// What T-Flow says of its errors, where a scenario cannot wait for so many

async function saysOfErrors(world: TFlowWorld, errors: ServerError[], dropped: number) {
  const { page } = await world.app();
  await page.route('**/api/errors', (route) => route.fulfill({ json: { errors, dropped } }));
}

const errorNumbered = (number: number): ServerError => ({
  id: `e${number}`,
  at: new Date(Date.now() - number * 1_000).toISOString(),
  message: `Error ${number}.`,
  cause: null,
  details: null,
  work: null,
});

Given(
  'T-Flow will say that it keeps {int} errors, and that it let {int} older ones go',
  (world: TFlowWorld, count: number, dropped: number) =>
    saysOfErrors(
      world,
      Array.from({ length: count }, (_, at) => errorNumbered(at + 1)),
      dropped,
    ),
);

Given(
  'T-Flow will say that it keeps the error {string}, with the details {string}',
  (world: TFlowWorld, message: string, details: string) =>
    saysOfErrors(world, [{ ...errorNumbered(1), message, details }], 0),
);

// What lies behind it

Then(
  'the agent of the work is still at work, and was not interrupted',
  async (world: TFlowWorld) => {
    expectThat(await world.workNow()).toMatchObject({ state: 'working' });
    const { log } = (await world.app()).work.session;
    await expect(log).toBeVisible();
    await expect(log).not.toContainText(/interrupted/i);
  },
);
