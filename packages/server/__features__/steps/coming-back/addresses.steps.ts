import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { leadToTheSame } from '../../../src/workspace/remote-address.js';

/** A remote as it is written, and the folder of the repository that has it. */
type RemoteAddress = Parameters<typeof leadToTheSame>[0];

/** Two remotes that a scenario compares, and whether they lead to the same repository. */
class ComparedRemotes {
  private same: boolean | null = null;

  compare(one: RemoteAddress, other: RemoteAddress): void {
    this.same = leadToTheSame(one, other);
  }

  get areTheSame(): boolean {
    if (this.same === null) throw new Error('No step before this one compares two remotes.');
    return this.same;
  }
}

/** Both are of a repository in one folder. */
When(
  'T-Flow compares the remotes {string} and {string}',
  (world: TFlowWorld, address: string, other: string) => {
    const from = '/code/switchyard';
    world.its(ComparedRemotes).compare({ address, from }, { address: other, from });
  },
);

When(
  'T-Flow compares the remote {string} of a repository in {string} and {string} of one in {string}',
  (world: TFlowWorld, address: string, from: string, other: string, otherFrom: string) => {
    world.its(ComparedRemotes).compare({ address, from }, { address: other, from: otherFrom });
  },
);

Then('the two lead to the same repository', (world: TFlowWorld) => {
  expect(world.its(ComparedRemotes).areTheSame).toBe(true);
});

Then('the two lead to different repositories', (world: TFlowWorld) => {
  expect(world.its(ComparedRemotes).areTheSame).toBe(false);
});
