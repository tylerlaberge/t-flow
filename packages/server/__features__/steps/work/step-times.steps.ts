import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

const yesIf = (time: string | null) => (time === null ? 'no' : 'yes');

/** Every step of the flow, in its order, with whether it has each of its times in the current cycle. */
Then('the steps of the work say of their times:', async (world: TFlowWorld, table: DataTable) => {
  const { steps } = await world.workNow();
  expect(
    steps.map(({ step, startedAt, endedAt }) => ({
      step,
      began: yesIf(startedAt),
      done: yesIf(endedAt),
    })),
  ).toEqual(table.hashes());
});

Then('no step began before the one before it was done', async (world: TFlowWorld) => {
  const { steps } = await world.workNow();
  const begun = steps.filter((step) => step.startedAt !== null);
  expect(begun.length).toBeGreaterThan(1);
  for (const [index, step] of begun.entries()) {
    const before = begun[index - 1];
    if (before)
      expect(Date.parse(step.startedAt ?? '')).toBeGreaterThanOrEqual(
        Date.parse(before.endedAt ?? ''),
      );
  }
});
