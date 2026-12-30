import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';

Then(
  'the request is refused with status {int} and the code {string}',
  (world: TFlowWorld, status: number, code: string) => {
    expect(world.request.refusal).toMatchObject({ status, code });
  },
);

Then('the answer to the request says the same of the work', async (world: TFlowWorld) => {
  expect(world.request.answer).toEqual(await world.workNow());
});
