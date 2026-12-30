import type { Project } from '@t-flow/testing/api/types';
import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import { Ledger } from '@t-flow/testing/features/ledger';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { z } from 'zod';
import { Listening } from '../sessions/listening.js';
import { There } from '../starting/there.js';
import { inWords, OnTheDisk } from './on-the-disk.js';

// What T-Flow says when it is asked from one repository or another, and the work of each.

const AN_ID = /^[\w-]+$/;

/** Of `none` it is asked from no repository, as the app does that was opened outside of any. */
async function askedFrom(world: TFlowWorld, id: string): Promise<Project> {
  const { api } = await world.tFlow();
  expect(id).toMatch(AN_ID);
  return (id === 'none' ? api : api.in(id)).project();
}

/** The agents that run are written as those that do, of those that may at once. */
Then(
  'T-Flow says this of itself, asked from each of these repositories:',
  async (world: TFlowWorld, table: DataTable) => {
    const folderOf = await world.its(OnTheDisk).namer();
    for (const row of table.hashes()) {
      const id = row['asked from'] ?? '';
      const { repository, directory, agents, needsYou } = await askedFrom(world, id);
      expect({
        'asked from': id,
        repository: repository ?? 'none',
        folder: directory === null ? 'none' : folderOf(directory),
        'agents that run': `${agents.running} of ${agents.limit}`,
        'in the queue': `${agents.queued}`,
        'work that needs the human': `${needsYou}`,
      }).toEqual(row);
    }
  },
);

Then('it does not say whether any repository is trusted', async (world: TFlowWorld) => {
  expect((await askedFrom(world, 'none')).trust).toBeNull();
});

/** The check of git, which is of one repository. Every repository of the board is in the table. */
Then('T-Flow says this of git in each repository:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  const said = (await api.repositories()).map(async ({ id }) => {
    const check = (await askedFrom(world, id)).checks.find((one) => one.id === 'git');
    return { id, 'is well': check?.ok ? 'yes' : 'no', 'and says': check?.text };
  });
  expect(await Promise.all(said)).toEqual(table.hashes());
});

/** The last that it was told of them. */
Then(
  'the app is told of these repositories, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const Told = z.object({
      repositories: z.array(
        z.object({ id: z.string(), standing: z.enum(['ready', 'not-trusted', 'not-there']) }),
      ),
    });
    const last = () => {
      const event = world.its(Listening).all('repositories').at(-1);
      return event === undefined
        ? []
        : Told.parse(event).repositories.map(({ id, standing }) => ({
            id,
            'how it stands': inWords(standing),
          }));
    };
    await expect.poll(last).toEqual(table.hashes());
  },
);

// The work

Then(
  'the board has the work of these repositories, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const { api } = await world.tFlow();
    const said = (await api.listWork()).map(({ title, repository }) => ({
      work: title,
      repository,
    }));
    expect(said).toEqual(table.hashes());
  },
);

Then('whoever asks from quietloop\\/ledger is shown the same board', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const ledger = await world.its(Ledger).onTheBoard();
  expect(await ledger.api.listWork()).toEqual(await api.listWork());
});

Then('every piece of work says that it was taken up again', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const work = await api.listWork();
  expect(work.length).toBeGreaterThan(0);
  expect(work.filter(({ resumed }) => !resumed)).toEqual([]);
});

Given(
  'work {string} in quietloop\\/ledger, which waits in the queue',
  async (world: TFlowWorld, title: string) => {
    const { works, project } = await world.its(Ledger).onTheBoard();
    const work = await works.add(title);
    expect(work).toMatchObject({ title, state: 'queued', repository: project.id });
    world.work.add(work);
  },
);

Given(
  'work {string} in quietloop\\/ledger, which waits at the gate {string}',
  async (world: TFlowWorld, title: string, gate: string) => {
    const { works, project } = await world.its(Ledger).onTheBoard();
    const work = await works.addAt(gate, { description: title });
    expect(work).toMatchObject({ title, state: 'waiting', step: gate, repository: project.id });
    world.work.add(work);
  },
);

Then(
  'its worktree is the only one of quietloop\\/ledger, with the README of quietloop\\/ledger in it',
  async (world: TFlowWorld) => {
    const { project } = await world.its(Ledger).onTheBoard();
    const work = await world.workNow();
    expect(await project.worktrees()).toEqual([work.worktree]);
    await hasTheReadmeOfLedger(world);
  },
);

/** As that repository has it at its last commit. */
async function hasTheReadmeOfLedger(world: TFlowWorld): Promise<void> {
  const { project } = await world.its(Ledger).onTheBoard();
  const { works } = await world.tFlow();
  const readme = await project.git('show', 'main:README.md');
  expect(readme).toContain('# ledger');
  expect((await works.file(world.work, 'README.md')).trim()).toBe(readme);
}

Then('the README of quietloop\\/ledger is in its worktree', hasTheReadmeOfLedger);

Then('its branch is one of quietloop\\/ledger', async (world: TFlowWorld) => {
  const { project } = await world.its(Ledger).onTheBoard();
  expect(await project.branches()).toContain((await world.workNow()).branch);
});

Then(
  'quietloop\\/switchyard still has just the branch {string}',
  async (world: TFlowWorld, branch: string) => {
    const { project } = await world.tFlow();
    expect(await project.branches()).toEqual([branch]);
  },
);

Then('quietloop\\/switchyard has no branch for the work', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  const branches = await project.branches();
  expect(branches).toContain('main');
  expect(branches).not.toContain((await world.workNow()).branch);
});

Then('T-Flow does not have the file {string} any more', async (world: TFlowWorld, name: string) => {
  const { project } = await world.repository();
  const { id } = world.its(AttachedFiles).called(name);
  expect(await project.home.exists('files')).toBe(true);
  expect(await project.home.exists(`files/${id}`)).toBe(false);
});

// T-Flow where it was only ever started outside of any repository

Then('no repository is on the board there', async (world: TFlowWorld) => {
  expect(await world.its(There).tFlow.api.repositories()).toEqual([]);
});

When('the human adds work there', async (world: TFlowWorld) => {
  const { api } = world.its(There).tFlow;
  await world.request.send(api.addWork({ description: 'Write a greeting' }));
});

Then(
  'T-Flow has checked these there, and nothing else:',
  async (world: TFlowWorld, table: DataTable) => {
    const { checks } = await world.its(There).tFlow.api.project();
    expect(checks.map(({ id }) => [id])).toEqual(table.raw());
  },
);
