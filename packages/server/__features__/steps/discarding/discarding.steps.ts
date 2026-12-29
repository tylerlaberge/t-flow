import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// Work that the human discards: off the board for good, with its agent and its worktree. What goes on
// existing of it is what its agent had committed.

/** The branch on which an agent committed something, by its name in git. */
class CommittedTo {
  branch = '';
}

Given(
  'its agent committed {string} on the branch of the work',
  async (world: TFlowWorld, message: string) => {
    const { project } = await world.tFlow();
    const work = await world.workNow();
    await project.gitIn(work, 'commit', '--allow-empty', '--message', message);
    world.its(CommittedTo).branch = work.branch;
  },
);

When('the human discards the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await world.request.send(api.removeWork(world.work.called(title)));
});

/** One after the other. Each has to be taken off the board. */
When('the human discards this work:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  for (const [title = ''] of table.raw()) await api.removeWork(world.work.called(title));
});

When('the human discards work that does not exist', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await world.request.send(api.removeWork('no-such-work'));
});

Then(
  'the work {string} cannot be found any more: status {int}, code {string}',
  async (world: TFlowWorld, title: string, status: number, code: string) => {
    const { api } = await world.tFlow();
    await expect(api.work(world.work.called(title))).rejects.toMatchObject({ status, code });
  },
);

/** Nothing that it does is taken in: nobody knows of such an agent. */
Then('its agent is gone', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  await expect(agents.of(world.work).says('Still here?')).rejects.toMatchObject({ status: 404 });
});

Then('there is no work on the board, and no worktree', async (world: TFlowWorld) => {
  const { api, project } = await world.tFlow();
  expect(await api.listWork()).toEqual([]);
  expect(await project.worktrees()).toEqual([]);
});

Then(
  'git still has the branch of the work, with the commit {string} at its end',
  async (world: TFlowWorld, message: string) => {
    const { project } = await world.tFlow();
    const { branch } = world.its(CommittedTo);
    expect(await project.branches()).toContain(branch);
    expect(await project.git('log', '-1', '--format=%s', branch)).toBe(message);
  },
);
