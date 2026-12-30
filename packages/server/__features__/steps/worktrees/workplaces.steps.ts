import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { z } from 'zod';
import { NotNow } from '../../../src/agents/not-now.js';
import type { WorkRecord } from '../../../src/work/work-record.js';
import type { Workplace } from '../../../src/workspace/workspace.js';
import { BoardByItself } from '../repositories/board-by-itself.js';
import { MadeWorktrees } from './made-worktrees.js';

// Where the agents of a board by itself can work, and what T-Flow says when that is gone.

const its = (world: TFlowWorld) => world.its(BoardByItself);

const NOT_BEGUN: Partial<WorkRecord> = { agentReference: null };

const addsWork =
  (unusual: Partial<WorkRecord>) => async (world: TFlowWorld, title: string, folder: string) => {
    await its(world).addWork(folder, title, unusual);
  };

Given('work {string} of the repository in {string}, which no agent has begun', addsWork(NOT_BEGUN));

Given(
  'work {string} of the repository in {string}, which waits at a gate',
  addsWork({ state: 'waiting' }),
);

Given(
  'work {string} of the repository in {string}, which has failed',
  addsWork({ state: 'failed', failure: 'Something.' }),
);

const Row = z.object({
  work: z.string(),
  state: z.enum(['working', 'asking', 'waiting']),
  'an agent has begun it': z.enum(['yes', 'no']),
  'its worktree': z.enum(['is there', 'was deleted']),
});

Given(
  'this work of the repository in {string}:',
  async (world: TFlowWorld, folder: string, table: DataTable) => {
    for (const row of z.array(Row).parse(table.hashes())) {
      const begun = row['an agent has begun it'] === 'yes' ? {} : NOT_BEGUN;
      await its(world).addWork(folder, row.work, { state: row.state, ...begun });
      if (row['its worktree'] === 'was deleted') await its(world).deleteWorktreeOf(row.work);
    }
  },
);

/** The work that an agent was to start on last, and the folder that T-Flow gave it. */
class ToStart {
  title = '';
  folder: string | null = null;
}

When('an agent is to start on {string}', (world: TFlowWorld, title: string) => {
  const start = world.its(ToStart);
  start.title = title;
  start.folder = null;
  return its(world).tries(async () => {
    const { workplaces } = await its(world).board();
    start.folder = await workplaces.forAgent(its(world).workBefore(title).id);
  });
});

Then(
  'it gets a worktree of the repository in {string} that is there, and the board says where',
  async (world: TFlowWorld, repository: string) => {
    const { title, folder } = world.its(ToStart);
    const { worktrees } = its(world).openedIn(repository).tools;
    expect(folder).toBe((await its(world).workNow(title)).worktree);
    expect(await worktrees.fateOf(folder ?? '')).toBe('ours');
  },
);

/** What it was to be told is kept, and the work is taken up with that once agents run there again. */
Then(
  'T-Flow puts that off, since no agent runs in {string} now',
  (world: TFlowWorld, name: string) => {
    expect(its(world).refusal).toBeInstanceOf(NotNow);
    expect(its(world).refusal.message).toBe(`No agent runs in ${name} now.`);
  },
);

/** The commit is the current one of the branch that is checked out in the repository. */
Then(
  '{string} is on the branch {string}, which begins at the commit {string}',
  async (world: TFlowWorld, title: string, branch: string, message: string) => {
    const kept = await world.its(MadeWorktrees).workspaceOf(title);
    const { git } = await its(world).disk();
    expect(kept.branch).toBe(branch);
    expect(await git(kept.worktree, 'log', '-1', '--format=%s', kept.baseCommit)).toBe(message);
    expect(await git(kept.worktree, 'rev-parse', branch)).toBe(kept.baseCommit);
  },
);

// What the human does, that has a worktree made anew

/** The place that T-Flow found for the agent of a piece of work, and the title of that. */
class FoundPlace {
  private found: { title: string; place: Workplace } | null = null;

  keep(title: string, place: Workplace): void {
    this.found = { title, place };
  }

  get title(): string {
    return this.last.title;
  }

  get place(): Workplace {
    return this.last.place;
  }

  private get last() {
    if (this.found === null) throw new Error('No step before this one looks for such a place.');
    return this.found;
  }
}

When(
  'the human writes to the agent of {string}, and T-Flow looks after its worktree',
  async (world: TFlowWorld, title: string) => {
    const { workplaces } = await its(world).board();
    const place = await workplaces.toBeWrittenTo(its(world).workBefore(title).id);
    world.its(FoundPlace).keep(title, place);
  },
);

When(
  'the human retries {string}, and T-Flow looks after its worktree',
  async (world: TFlowWorld, title: string) => {
    const { workplaces } = await its(world).board();
    const place = await workplaces.toTryAgain(its(world).workBefore(title).id);
    world.its(FoundPlace).keep(title, place);
  },
);

Then('T-Flow makes nothing anew', (world: TFlowWorld) => {
  expect(world.its(FoundPlace).place).toEqual({ kind: 'there' });
});

/** Nothing of the old one was left. */
Then(
  'T-Flow has made it anew in {string}, with the same branch and the same first commit',
  async (world: TFlowWorld, folder: string) => {
    const { title, place } = world.its(FoundPlace);
    const workspace = await world.its(MadeWorktrees).workspaceOf(title);
    expect(workspace.worktree).toBe(await its(world).path(folder));
    expect(place).toEqual({ kind: 'anew', workspace, leftAt: null });
  },
);

/** Why the worktree could not be made anew. */
function whyNot(world: TFlowWorld): string {
  const { place } = world.its(FoundPlace);
  if (place.kind !== 'lost') throw new Error(`T-Flow found this: ${place.kind}.`);
  return place.why;
}

/** Whole, and to the letter. A folder in curly brackets stands for its whole path. */
Then('T-Flow cannot make it anew, and says {string}', async (world: TFlowWorld, words: string) => {
  expect(whyNot(world)).toBe(await its(world).withPaths(words));
});

Then(
  'T-Flow cannot make it anew, and says that it is gone, that it could not be made anew, and with what git failed',
  async (world: TFlowWorld) => {
    const { worktree } = await world.its(MadeWorktrees).workspaceOf(world.its(FoundPlace).title);
    const [gone, , failure = ''] = whyNot(world).split(/(?<=\.) (It could not be made anew: )/);
    expect(gone).toBe(`Its worktree is gone: ${worktree}.`);
    expect(failure).toMatch(/^git .*failed/);
  },
);

// Agents that an earlier server left at work

/** The titles of the work whose agents T-Flow found to be lost. */
class LostAgents {
  titles: string[] | null = null;
}

async function takesUp(world: TFlowWorld, repositories: string[]): Promise<void> {
  const { workplaces, works } = await its(world).board();
  const lost = await workplaces.lostIn(repositories);
  world.its(LostAgents).titles = works
    .all()
    .filter(({ id }) => lost.has(id))
    .map(({ title }) => title);
  expect(world.its(LostAgents).titles).toHaveLength(lost.size);
}

When('T-Flow takes up the agents of {string} again', (world: TFlowWorld, id: string) =>
  takesUp(world, [id]),
);

When('T-Flow takes up the agents of no repository', (world: TFlowWorld) => takesUp(world, []));

Then('the agents of this work are lost, and no others:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(LostAgents).titles).toEqual(table.raw().flat());
});

Then('no agents are lost', (world: TFlowWorld) => {
  expect(world.its(LostAgents).titles).toEqual([]);
});
