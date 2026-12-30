import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Drafts } from '../adding-a-flow/drafts.js';

// A flow for one repository, which the human describes and Claude writes.

/** Asked from quietloop/ledger, whether the human trusts it or not. */
When('the human describes a flow in "ledger"', async (world: TFlowWorld) => {
  const { api } = await world.its(Ledger).notTrustedYet();
  const description = 'A bug fix, only for this repository.';
  await world.request.send(api.draftFlow({ description }));
});

Then('the draft is only for {string}', (world: TFlowWorld, repository: string) => {
  expect(world.its(Drafts).draft.flow.repositories).toEqual([repository]);
});
