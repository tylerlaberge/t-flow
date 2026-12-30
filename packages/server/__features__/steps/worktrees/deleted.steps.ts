import { rm } from 'node:fs/promises';
import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { pathExists } from '@t-flow/testing/project/temp-project';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { placeOf } from './where-it-was.js';

// Work whose worktree somebody deletes, and one that is made anew for it. "Its" is of the work that was
// spoken of last. A slash between two words offers a choice in a step, unless there is a backslash before it.

/** The sentences of a reason, with the worktree and the branch of the work in their places. */
function reasonOf(table: DataTable, work: Work): string {
  return table
    .raw()
    .flat()
    .join(' ')
    .replaceAll('{worktree}', placeOf(work))
    .replaceAll('{branch}', work.branch);
}

/** T-Flow goes on to run, and is not told. */
Given('somebody deleted the worktree of the work', async (world: TFlowWorld) => {
  await rm(placeOf(await world.workNow()), { recursive: true });
});

/** git has forgotten the worktree too, or it would not delete the branch. */
Given('somebody deleted the worktree of the work, and its branch', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  const work = await world.workNow();
  await rm(placeOf(work), { recursive: true });
  await project.git('worktree', 'prune');
  await project.git('branch', '-D', work.branch);
});

Given(
  'its agent made the branch {string}, and has it checked out in its worktree',
  async (world: TFlowWorld, branch: string) => {
    const { project } = await world.tFlow();
    await project.gitIn(await world.workNow(), 'checkout', '--quiet', '-b', branch);
  },
);

/** Whole, and to the letter. */
Then(
  'it failed for this reason, where \\{worktree} and \\{branch} are its own:',
  async (world: TFlowWorld, table: DataTable) => {
    const work = await world.workNow();
    expect(work.failure).toBe(reasonOf(table, work));
  },
);

Then(
  'the request is refused with this reason, where \\{worktree} and \\{branch} are those of the work:',
  async (world: TFlowWorld, table: DataTable) => {
    const { status, code, message } = world.request.refusal;
    expect(message).toBe(`${status} ${code}: ${reasonOf(table, await world.workNow())}`);
  },
);

Then(
  'the last commit in its worktree is {string}, with the branch of the work checked out',
  async (world: TFlowWorld, message: string) => {
    const { project } = await world.tFlow();
    const work = await world.workNow();
    expect(await project.gitIn(work, 'branch', '--show-current')).toBe(work.branch);
    expect(await project.gitIn(work, 'log', '-1', '--format=%s')).toBe(message);
  },
);

/** Besides the checkout of the repository itself. It is really there. */
Then('its worktree is the only one that git knows of', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  const worktree = placeOf(await world.workNow());
  expect(await project.worktrees()).toEqual([worktree]);
  expect(await pathExists(worktree)).toBe(true);
});

Then('git knows of no worktree', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  expect(await project.worktrees()).toEqual([]);
});

Then(
  'T-Flow says that it could take up no agent, and that {int} was/were lost',
  async (world: TFlowWorld, lost: number) => {
    const { api } = await world.tFlow();
    const none = { resumed: 0, waitingOnYou: 0, gatesOpen: 0 };
    expect((await api.project()).restored).toEqual({ ...none, lost });
  },
);

/** How two requests that the human sent at the same moment came out. */
class SentAtOnce {
  came: PromiseSettledResult<unknown>[] = [];
}

When('the human retries the work twice at the same moment', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { id } = world.work;
  world.its(SentAtOnce).came = await Promise.allSettled([api.retry(id), api.retry(id)]);
});

Then('one of the two is taken, and the other is refused', (world: TFlowWorld) => {
  const { came } = world.its(SentAtOnce);
  expect(came.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
});

When(
  'the human writes {string} and {string} to the agent at the same moment',
  async (world: TFlowWorld, one: string, other: string) => {
    const { api } = await world.tFlow();
    const { id } = world.work;
    await Promise.all([api.say(id, one), api.say(id, other)]);
  },
);

// What its agent was told

Then(
  'its agent has read just these messages of the human, in any order:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    const read = await agents.of(world.work).heard();
    expect(read.toSorted()).toEqual(table.raw().flat().toSorted());
  },
);

async function toldWith(world: TFlowWorld, text: string): Promise<string[]> {
  const { agents } = await world.tFlow();
  return (await agents.of(world.work).told()).filter((told) => told.includes(text));
}

Then('its agent was told just once that its worktree was made anew', async (world: TFlowWorld) => {
  expect(await toldWith(world, 'Your worktree was made anew')).toHaveLength(1);
});

Then(
  'its agent was told {string} in just one instruction',
  async (world: TFlowWorld, text: string) => {
    expect(await toldWith(world, text)).toHaveLength(1);
  },
);

/** At a gate it waits for nothing after that: the work goes on waiting for the human. */
When('its agent says {string}, and ends its turn', async (world: TFlowWorld, text: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).says(text);
  await agents.of(world.work).stops();
});

When('the human pauses the work, and resumes it', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect(await api.pause(world.work.id)).toMatchObject({ state: 'paused' });
  expect(await api.resume(world.work.id)).toMatchObject({ state: 'working' });
});
