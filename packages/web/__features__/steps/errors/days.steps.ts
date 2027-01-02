import { expect } from '@playwright/test';
import type { ServerError } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { startOfDay, timeOfDayExactly } from '../../../src/stores/time/spans';
import { saysOfErrors } from './kept';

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

/** All else that it says of itself is so. */
Given(
  'T-Flow will say that it was started in the last minute of yesterday',
  async (world: TFlowWorld) => {
    const { page } = await world.app();
    const startedAt = new Date(times().yesterday).toISOString();
    await page.route('**/api/project*', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), startedAt } });
    });
  },
);

Then(
  'the list says that it has what went wrong since 23:59 of yesterday, with that day',
  async (world: TFlowWorld) => {
    const { errors } = await world.app();
    const day = new Date(times().yesterday).toDateString();
    await expect(errors.dialog).toContainText(
      `What went wrong in T-Flow since it started at 23:59 on ${day}, newest first.`,
    );
  },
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
