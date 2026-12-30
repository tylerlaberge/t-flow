import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';

// The repository that a link is of, and the branch that its work would have there. A slash between two words
// offers a choice in a step, unless there is a backslash before it.

/** The folders are those that the repositories were put on the board by, in that order. */
Then(
  'the link is of the repository {string}, which on the board is both {string} and {string}',
  (world: TFlowWorld, name: string, one: string, other: string) => {
    expect(world.request.answer).toMatchObject({ repository: { name, known: [one, other] } });
  },
);

Then('the link does not say which repository it is of', (world: TFlowWorld) => {
  expect(world.request.answer).toMatchObject({ repository: null });
});

Given(
  'there is a branch {string} already in quietloop\\/ledger',
  async (world: TFlowWorld, branch: string) => {
    const { project } = await world.its(Ledger).onTheBoard();
    await project.git('branch', branch);
  },
);

Then(
  'its work would be called {string}, and be on the branch {string}',
  (world: TFlowWorld, name: string, branch: string) => {
    expect(world.request.answer).toMatchObject({ name, branch });
  },
);

Then(
  'its work would be called {string}, and have no branch yet',
  (world: TFlowWorld, name: string) => {
    expect(world.request.answer).toMatchObject({ name, branch: null });
  },
);
