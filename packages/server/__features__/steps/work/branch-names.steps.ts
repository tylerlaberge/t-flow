import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { BranchName } from '../../../src/workspace/branch-name.js';

/** The branch that a scenario has named, and how many others have the name of a title already. */
class NamedBranch {
  readonly others = new Map<string, number>();
  name = '';
}

Given(
  '{int} other branch(es) that have the name of the title {string}',
  (world: TFlowWorld, others: number, title: string) => {
    world.its(NamedBranch).others.set(title, others);
  },
);

When(
  'a piece of work with the title {string} gets its branch',
  (world: TFlowWorld, title: string) => {
    const branch = world.its(NamedBranch);
    branch.name = new BranchName(title).nth(1 + (branch.others.get(title) ?? 0));
  },
);

Then('the branch is called {string}', (world: TFlowWorld, name: string) => {
  expect(world.its(NamedBranch).name).toBe(name);
});
