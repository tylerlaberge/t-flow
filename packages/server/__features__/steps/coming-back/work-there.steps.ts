import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import { NewCopy } from '@t-flow/testing/features/new-copy';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// The work of quietloop/switchyard once that is at another place, or in another copy. What a piece of work
// "had" is what the board said of it when T-Flow last ran in the first copy.

const had = (world: TFlowWorld) => world.its(NewCopy).workBefore(world.work.id);

/** The worktree that it had, by its whole path. */
function worktreeItHad(world: TFlowWorld): string {
  const { worktree } = had(world).work;
  if (worktree === null) throw new Error('The work had no worktree.');
  return worktree;
}

/** The same lines, and none after them. */
Then('the session of the work says just what it said before', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { session } = had(world);
  expect(session).not.toEqual([]);
  expect((await api.session(world.work.id)).entries).toEqual(session);
});

/** Every byte of it. */
Then(
  'the file {string} of the work can still be fetched',
  async (world: TFlowWorld, name: string) => {
    const { api } = await world.tFlow();
    const { status, bytes } = await api.download(world.its(AttachedFiles).called(name));
    const samples = new SampleFiles();
    expect(status).toBe(200);
    expect(bytes.equals(await samples.bytes(samples.path(name)))).toBe(true);
  },
);

/** As git lists them there, besides the checkout itself. */
Then('its worktree is the only one of the new copy', async (world: TFlowWorld) => {
  const { worktree } = await world.workNow();
  expect(worktree).not.toBeNull();
  expect(await world.its(NewCopy).project.worktrees()).toEqual([worktree]);
});

/** Besides the checkout itself. git goes on calling each by the letters that it was made with. */
Then(
  'git lists {int} worktree(s) of the repository there',
  async (world: TFlowWorld, count: number) => {
    expect(await world.its(NewCopy).project.worktrees()).toHaveLength(count);
  },
);

Then(
  'the new copy has no worktrees, and only the branch {string}',
  async (world: TFlowWorld, branch: string) => {
    const { project } = world.its(NewCopy);
    expect(await project.worktrees()).toEqual([]);
    expect(await project.branches()).toEqual([branch]);
  },
);

/** Its state and its step, as it comes to them: whoever asks for a retry need not wait for that. */
Then(
  'the work comes to have failed on the step {string}, and needs the human',
  async (world: TFlowWorld, step: string) => {
    await expect
      .poll(() => world.workNow(), { timeout: 10_000 })
      .toMatchObject({ state: 'failed', step, needsYou: true });
  },
);

/** Every sentence of the reason, and no other. */
Then(
  'it failed for this reason, with the worktree and the branch that it had:',
  async (world: TFlowWorld, table: DataTable) => {
    const { branch } = had(world).work;
    const said = table
      .raw()
      .map(([sentence = '']) => sentence)
      .join(' ')
      .replaceAll('{worktree}', worktreeItHad(world))
      .replaceAll('{branch}', branch);
    expect((await world.workNow()).failure).toBe(said);
  },
);

Then('its agent was told nothing more than before', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  const before = had(world).session.flatMap((entry) =>
    entry.kind === 'instruction' ? [entry.text] : [],
  );
  expect(before).not.toEqual([]);
  expect(await agents.of(world.work).told()).toEqual(before);
});

Then(
  'the last commit in its worktree is {string}, on the branch that it had',
  async (world: TFlowWorld, message: string) => {
    const { project } = world.its(NewCopy);
    const work = await world.workNow();
    expect(work.branch).toBe(had(world).work.branch);
    expect(await project.gitIn(work, 'branch', '--show-current')).toBe(work.branch);
    expect(await project.gitIn(work, 'log', '-1', '--format=%s')).toBe(message);
  },
);

/** It is at the same place in the folder of the repository as before. */
Then(
  'its worktree has moved along from {string} to {string}, with the branch of the work checked out',
  async (world: TFlowWorld, from: string, to: string) => {
    const { project } = await world.repository();
    const now = await world.workNow();
    const moved = worktreeItHad(world).replace(project.outside(from), project.outside(to));
    expect(now.worktree).toBe(moved);
    expect(now.branch).toBe(had(world).work.branch);
    const checkedOut = await world.its(NewCopy).project.gitIn(now, 'branch', '--show-current');
    expect(checkedOut).toBe(now.branch);
  },
);

Then(
  'the file {string} of its worktree says {string}',
  async (world: TFlowWorld, name: string, text: string) => {
    const { works } = await world.tFlow();
    expect(await works.file(world.work, name)).toBe(text);
  },
);

Then('the work has another worktree than it had', async (world: TFlowWorld) => {
  const { worktree } = await world.workNow();
  expect(worktree).not.toBeNull();
  expect(worktree).not.toBe(worktreeItHad(world));
});

Then(
  'the file {string} in the worktree that it had still says {string}',
  async (world: TFlowWorld, name: string, text: string) => {
    expect(await readFile(join(worktreeItHad(world), name), 'utf8')).toBe(text);
  },
);
