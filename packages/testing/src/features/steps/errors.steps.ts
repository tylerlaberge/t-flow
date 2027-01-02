import { chmod, rm, writeFile } from 'node:fs/promises';
import { Given } from 'quickpickle';
import { expect } from 'vitest';
import { SampleFiles } from '../../project/sample-files.js';
import type { TFlowWorld } from '../t-flow-world.js';

// What goes wrong in T-Flow itself. Each has a cause on the disk, as it may have at the human's.

const samples = new SampleFiles();

/**
 * It is an error that T-Flow does not foresee. A scenario says first what it comes from: a branch "tf", say,
 * where git can make no "tf/bump-node-to-22" any more.
 */
Given('T-Flow fails/failed to add the work {string}', async (world: TFlowWorld, title: string) => {
  const { api } = await world.tFlow();
  await expect(api.addWork({ description: title })).rejects.toMatchObject({
    status: 500,
    code: 'internal_error',
  });
});

/**
 * The work is off the board all the same, and the human was answered that it is: nobody is told of the files
 * by an answer. They are in a folder that nothing may be taken out of.
 */
Given(
  'the human discards/discarded the work {string}, and T-Flow fails/failed to delete its files',
  async (world: TFlowWorld, title: string) => {
    const { api, project } = await world.tFlow();
    const { id } = await api.upload(samples.log);
    const work = await api.addWork({ description: title, attachments: [id] });
    world.work.add(work);
    const folder = project.home.path('files', id);
    await chmod(folder, 0o500);
    await world.closing.add(() => chmod(folder, 0o700));
    await api.removeWork(work.id);
    await expect(api.work(work.id)).rejects.toMatchObject({ status: 404 });
  },
);

async function failedWork(world: TFlowWorld, title: string): Promise<string> {
  const { api, agents } = await world.tFlow();
  const work = await api.addWork({ description: title });
  world.work.add(work);
  await agents.of(work).fails('The network is down.');
  const { state, worktree } = await world.workNow();
  expect(state).toBe('failed');
  if (worktree === null) throw new Error(`"${title}" has no worktree.`);
  return worktree;
}

/** git keeps what it has of worktrees in a folder of its own, and a file is in the place of that. */
Given(
  'work {string} that failed, whose worktree is gone and cannot be made anew by git',
  async (world: TFlowWorld, title: string) => {
    const worktree = await failedWork(world, title);
    const { project } = await world.tFlow();
    await rm(worktree, { recursive: true });
    await project.delete('.git/worktrees');
    await project.write('.git/worktrees', '');
  },
);

/** T-Flow cannot even come to ask git: there is no folder to make the worktree in. */
Given(
  'work {string} that failed, and a file in the place of the folder for worktrees',
  async (world: TFlowWorld, title: string) => {
    await failedWork(world, title);
    const { worktreesDirectory } = (await world.tFlow()).project;
    await rm(worktreesDirectory, { recursive: true });
    await writeFile(worktreesDirectory, '');
  },
);

/** It fails once more then, with what git says, and stays on the board. */
Given('the human retries/retried it in vain', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  await api.retry(world.work.id);
  expect(await world.workNow()).toMatchObject({
    state: 'failed',
    failure: expect.stringContaining('It could not be made anew'),
  });
});
