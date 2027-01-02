import type { AddWork } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';

// Work for a repository that has nothing committed, or not on the branch that is checked out.

const samples = new SampleFiles();

/** What the human sent for work that T-Flow refused. The app still has all of it in its form. */
class RefusedWork {
  input: AddWork | null = null;
}

Given(
  'the human was told that there are no commits for the work {string}, with the file {string}',
  async (world: TFlowWorld, description: string, file: string) => {
    const { api } = await world.tFlow();
    const input = { description, attachments: [(await api.upload(samples.path(file))).id] };
    await expect(api.addWork(input)).rejects.toMatchObject({ status: 409, code: 'no_commits' });
    world.its(RefusedWork).input = input;
  },
);

/** To the letter: the file is not sent a second time. */
When('the human adds that same work again', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { input } = world.its(RefusedWork);
  if (input === null) throw new Error('No step before this one has T-Flow refuse any work.');
  await world.request.send(api.addWork(input).then((work) => world.work.add(work)));
});

Then(
  "the repository has no branch, and no worktree but the human's own",
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    expect(await project.branches()).toEqual([]);
    expect(await project.worktrees()).toEqual([]);
  },
);

/** T-Flow looks at its repositories every few seconds. */
Then(
  'T-Flow soon says of git that it is well: {string}',
  async (world: TFlowWorld, words: string) => {
    const { api } = await world.tFlow();
    const git = async () => (await api.project()).checks.find(({ id }) => id === 'git');
    await expect.poll(git, { timeout: 15_000 }).toMatchObject({ ok: true, text: words });
  },
);

Given(
  'the human checked out a new branch {string}, with nothing committed on it',
  async (world: TFlowWorld, branch: string) => {
    const { project } = await world.repository();
    await project.git('checkout', '--quiet', '--orphan', branch);
    expect(await project.git('branch', '--show-current')).toBe(branch);
  },
);

/** As a disk that was full may leave it. */
Given(
  'the file in which git has the last commit of {string} is damaged',
  async (world: TFlowWorld, branch: string) => {
    const { project } = await world.tFlow();
    const file = `.git/refs/heads/${branch}`;
    expect(await project.exists(file)).toBe(true);
    await project.write(file, 'not a commit\n');
  },
);
