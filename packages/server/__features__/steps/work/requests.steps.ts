import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expect } from 'vitest';

Then(
  'the request is refused with status {int} and the code {string}',
  (world: TFlowWorld, status: number, code: string) => {
    expect(world.request.refusal).toMatchObject({ status, code });
  },
);

/** `says`: the whole reason, as the human reads it. */
Then(
  'the request is refused with status {int} and the code {string}, and says {string}',
  (world: TFlowWorld, status: number, code: string, reason: string) => {
    const { refusal } = world.request;
    expect(refusal).toMatchObject({ status, code });
    expect(refusal.message).toBe(`${status} ${code}: ${reason}`);
  },
);

Then('the answer to the request says the same of the work', async (world: TFlowWorld) => {
  expect(world.request.answer).toEqual(await world.workNow());
});
