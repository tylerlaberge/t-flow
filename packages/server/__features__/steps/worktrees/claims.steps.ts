import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { pathExists } from '@t-flow/testing/project/temp-project';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { placeOf } from './where-it-was.js';

// Two pieces of work that would have the same branch or the same worktree, where that of the first is gone.

/** The two, as each was when a step first spoke of it. */
class TwoOfAKind {
  private readonly works: Work[] = [];

  add(work: Work): void {
    this.works.push(work);
  }

  get first(): Work {
    return this.nth(0);
  }

  get other(): Work {
    return this.nth(1);
  }

  private nth(index: number): Work {
    const work = this.works[index];
    if (!work) throw new Error('No step before this one speaks of such work.');
    return work;
  }
}

Given(
  'T-Flow was stopped, its worktree was removed, its branch was renamed to {string}, and T-Flow was started',
  async (world: TFlowWorld, name: string) => {
    const { project, server } = await world.tFlow();
    const work = await world.workNow();
    world.its(TwoOfAKind).add(work);
    await server.stop();
    await project.git('worktree', 'remove', '--force', placeOf(work));
    await project.git('branch', '--move', work.branch, name);
    await server.start();
  },
);

When('the human adds other work, {string} too', async (world: TFlowWorld, title: string) => {
  const { works } = await world.tFlow();
  expect(world.its(TwoOfAKind).first.title).toBe(title);
  world.its(TwoOfAKind).add(await works.add(title));
});

Then(
  'the other work is on the branch {string}, in a worktree of its own',
  async (world: TFlowWorld, branch: string) => {
    const { first, other } = world.its(TwoOfAKind);
    expect(other.branch).toBe(branch);
    expect(placeOf(other)).not.toBe(placeOf(first));
    expect(await pathExists(placeOf(other))).toBe(true);
  },
);

const retriesTheFirst = async (world: TFlowWorld): Promise<void> => {
  const { api } = await world.tFlow();
  await world.request.send(api.retry(world.its(TwoOfAKind).first.id));
};

When('the human retries the first of the two', retriesTheFirst);

/** It says first that its worktree is gone. */
Then(
  'the first of the two has failed, and says {string}',
  async (world: TFlowWorld, why: string) => {
    const { api } = await world.tFlow();
    const { first } = world.its(TwoOfAKind);
    const { state, failure } = await api.work(first.id);
    expect(state).toBe('failed');
    expect(failure).toBe(`Its worktree is gone: ${placeOf(first)}. ${why}`);
  },
);

When(
  'the branch {string} is renamed to {string} again, and the human retries the first of the two',
  async (world: TFlowWorld, name: string, branch: string) => {
    const { project } = await world.tFlow();
    await project.git('branch', '--move', name, branch);
    await retriesTheFirst(world);
  },
);

Then('the first of the two is working, in the worktree that it had', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { id, worktree } = world.its(TwoOfAKind).first;
  expect(await api.work(id)).toMatchObject({ state: 'working', worktree });
  expect(await pathExists(worktree ?? '')).toBe(true);
});

// A branch that the human names

Given(
  'work {string} on the branch {string}, whose agent is on the step {string}',
  async (world: TFlowWorld, title: string, branch: string, step: string) => {
    const { works } = await world.tFlow();
    const work = await works.addAt(step, { description: title, branch });
    expect(work).toMatchObject({ title, branch, step, state: 'working' });
    world.work.add(work);
    world.its(TwoOfAKind).add(work);
  },
);

/** A worktree is named for its branch, with a hyphen for each slash. */
const nameFor = (branch: string) => branch.replaceAll('/', '-');

Given(
  'work {string} on the branch {string}, whose worktree would have the same name',
  async (world: TFlowWorld, title: string, branch: string) => {
    const { works } = await world.tFlow();
    expect(nameFor(branch)).toBe(nameFor(world.its(TwoOfAKind).first.branch));
    const work = await works.add(title, { branch });
    expect(work).toMatchObject({ title, branch, state: 'working' });
    world.work.add(work);
    world.its(TwoOfAKind).add(work);
  },
);

Then(
  'the worktree of {string} is in another place than that of {string} was',
  (world: TFlowWorld, other: string, first: string) => {
    const two = world.its(TwoOfAKind);
    expect([two.other.title, two.first.title]).toEqual([other, first]);
    expect(placeOf(two.other)).not.toBe(placeOf(two.first));
  },
);

Then(
  'the worktree of {string} is there, and is the only one that git knows of',
  async (world: TFlowWorld, title: string) => {
    const { api, project } = await world.tFlow();
    const worktree = placeOf(await api.work(world.work.called(title)));
    expect(await pathExists(worktree)).toBe(true);
    expect(await project.worktrees()).toEqual([worktree]);
  },
);
