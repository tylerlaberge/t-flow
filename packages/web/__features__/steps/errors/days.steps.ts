import { expect } from '@playwright/test';
import type { ServerError } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { startOfDay, timeOfDayExactly } from '../../../src/stores/time/spans';

// Errors of a T-Flow that has run for long. No scenario can wait for that: the page is told of them.

const DAYS = { today: 'An error of today.', yesterday: 'An error of yesterday.' };

const errorAt = (message: string, at: number): ServerError => ({
  id: message,
  at: new Date(at).toISOString(),
  message,
  cause: null,
  details: null,
  work: null,
});

async function saysOfErrors(world: TFlowWorld, errors: ServerError[], dropped: number) {
  const { page } = await world.app();
  await page.route('**/api/errors', (route) => route.fulfill({ json: { errors, dropped } }));
}

/** The last second of yesterday, and the first of today. */
const times = () => {
  const today = startOfDay(Date.now());
  return { today, yesterday: today - 1_000 };
};

Given(
  'T-Flow will say that it keeps an error of today and one of yesterday',
  (world: TFlowWorld) => {
    const { today, yesterday } = times();
    return saysOfErrors(world, [errorAt(DAYS.today, today), errorAt(DAYS.yesterday, yesterday)], 0);
  },
);

Given(
  'T-Flow will say that it keeps {int} errors, and that it let one older error go',
  (world: TFlowWorld, count: number) =>
    saysOfErrors(
      world,
      Array.from({ length: count }, (_, at) => errorAt(`Error ${at + 1}.`, Date.now() - at)),
      1,
    ),
);

/** All that the list has in the place of the time. */
const saysAsItsTime = async (world: TFlowWorld, message: string, words: string) => {
  const { errors } = await world.app();
  await expect(errors.saying(message).row.getByRole('time')).toHaveText(words);
};

Then('the error of today says its time alone', (world: TFlowWorld) =>
  saysAsItsTime(world, DAYS.today, timeOfDayExactly(times().today)),
);

Then('the error of yesterday says its day, and then its time', (world: TFlowWorld) => {
  const { yesterday } = times();
  const day = new Date(yesterday).toDateString();
  return saysAsItsTime(world, DAYS.yesterday, `${day} ${timeOfDayExactly(yesterday)}`);
});

Then('the list of errors says {string}', async (world: TFlowWorld, words: string) => {
  const { errors } = await world.app();
  await expect(errors.dialog.getByText(words, { exact: true })).toBeVisible();
});
