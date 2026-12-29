import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then } from 'quickpickle';
import { expect } from 'vitest';

// What became of work that was added, as T-Flow says when it is asked anew.

/** The stage of the work with this title. */
async function stageOf(world: TFlowWorld, title: string): Promise<string | null> {
  const { api } = await world.tFlow();
  return (await api.work(world.work.called(title))).stage;
}

Then('the work is called {string}', async (world: TFlowWorld, title: string) => {
  expect((await world.workNow()).title).toBe(title);
});

Then(
  'the work is called {string}, {int} times {string} and {string}',
  async (world: TFlowWorld, start: string, times: number, text: string, end: string) => {
    expect((await world.workNow()).title).toBe(`${start}${text.repeat(times)}${end}`);
  },
);

Then(
  'the work is called {int} times {string}',
  async (world: TFlowWorld, times: number, text: string) => {
    expect((await world.workNow()).title).toBe(text.repeat(times));
  },
);

Then('the description of the work is:', async (world: TFlowWorld, description: DocString) => {
  expect((await world.workNow()).description).toBe(`${description}`);
});

Then('the note of the work is {string}', async (world: TFlowWorld, note: string) => {
  expect((await world.workNow()).note).toBe(note);
});

Then('the work says that the human described it', async (world: TFlowWorld) => {
  expect((await world.workNow()).source).toEqual({ kind: 'described' });
});

Then(
  'the work says that it came from the link {string}',
  async (world: TFlowWorld, url: string) => {
    expect((await world.workNow()).source).toEqual({ kind: 'link', url });
  },
);

Then('the board has this work, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  expect((await api.listWork()).map((work) => work.title)).toEqual(table.raw().flat());
});

/** `in the stage` is empty for a file that came with the work. */
Then(
  'the work says that it has {int} files, and they are:',
  async (world: TFlowWorld, count: number, table: DataTable) => {
    const { api } = await world.tFlow();
    expect((await world.workNow()).attachments).toBe(count);
    const files = await api.attachments(world.work.id);
    expect(
      files.map(({ name, by, stage }) => ({
        file: name,
        'added by': by,
        'in the stage': stage ?? '',
      })),
    ).toEqual(table.hashes());
  },
);

// The flow

Then('the work follows the flow {string}', async (world: TFlowWorld, name: string) => {
  expect((await world.workNow()).flow.name).toBe(name);
});

Then(
  'the work {string} is on the stage {string}',
  async (world: TFlowWorld, title: string, stage: string) => {
    expect(await stageOf(world, title)).toBe(stage);
  },
);

Given(
  'the human renamed the stage {string} to {string} in the flows file, and T-Flow has read that',
  async (world: TFlowWorld, from: string, to: string) => {
    const { api, project } = await world.tFlow();
    await project.writeFlows((await project.readFlows()).replace(`name: ${from}`, `name: ${to}`));
    const stages = async () =>
      (await api.flows()).flows.flatMap((flow) => flow.stages.map((stage) => stage.name));
    await expect.poll(stages).toContain(to);
    expect(await stages()).not.toContain(from);
  },
);

// The branch and the worktree

Then('the work is on the branch {string}', async (world: TFlowWorld, branch: string) => {
  expect((await world.workNow()).branch).toBe(branch);
});

Then(
  'the name of that branch has at most {int} characters',
  async (world: TFlowWorld, most: number) => {
    expect((await world.workNow()).branch.length).toBeLessThanOrEqual(most);
  },
);

Then(
  'git has that branch, at the current commit of {string}',
  async (world: TFlowWorld, base: string) => {
    const { project } = await world.tFlow();
    const { branch } = await world.workNow();
    expect(await project.branches()).toContain(branch);
    expect(await project.git('rev-parse', branch)).toBe(await project.git('rev-parse', base));
  },
);

Then(
  'the worktree of the work is in the folder for worktrees that the settings name',
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    expect(await project.home.read('settings.yaml')).toContain(project.worktreesDirectory);
    expect((await world.workNow()).worktree).toContain(`${project.worktreesDirectory}/`);
  },
);

Then(
  'git has that worktree, with the branch {string} checked out',
  async (world: TFlowWorld, branch: string) => {
    const { project } = await world.tFlow();
    const work = await world.workNow();
    expect(await project.worktrees()).toContain(work.worktree);
    expect(await project.gitIn(work, 'branch', '--show-current')).toBe(branch);
  },
);
