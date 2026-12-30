import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { ChildProcessCommands } from '../../../src/system/child-process-commands.js';
import { Repository } from '../../../src/workspace/repository.js';
import type { Workspace } from '../../../src/workspace/workspace.js';
import { type WorktreeFate, WorktreeKeeper } from '../../../src/workspace/worktree-keeper.js';
import { BoardByItself } from '../repositories/board-by-itself.js';

// The places that worktrees are in, and who gets which, for a board by itself.

const its = (world: TFlowWorld) => world.its(BoardByItself);

const IN_WORDS: Record<WorktreeFate, string> = {
  ours: 'a worktree of its own',
  'not-ours': 'no worktree of its own',
  'cut-off': 'files that are cut off',
  gone: 'nothing',
};

Given('an empty folder {string}', (world: TFlowWorld, folder: string) =>
  its(world).makeFolder(folder),
);

Then(
  'the repository in {string} takes what is in these places for this:',
  async (world: TFlowWorld, repository: string, table: DataTable) => {
    const { worktrees } = its(world).openedIn(repository).tools;
    const said: Record<string, string>[] = [];
    for (const { place = '' } of table.hashes()) {
      const fate = await worktrees.fateOf(await its(world).path(place));
      said.push({ place, 'what it is': IN_WORDS[fate] });
    }
    expect(said).toEqual(table.hashes());
  },
);

// New work

Given(
  'the work {string} was taken off the board, and git still has its worktree on the list, but not its branch',
  async (world: TFlowWorld, title: string) => {
    const { id, branch, worktree } = await its(world).workNow(title);
    (await its(world).board()).works.delete(id);
    await its(world).git('switchyard', 'update-ref', '-d', `refs/heads/${branch}`);
    const listed = await its(world).git('switchyard', 'worktree', 'list', '--porcelain');
    expect(listed).toContain(`worktree ${worktree}\n`);
  },
);

Given(
  'work {string} of the repository in {string}, said to be in {string}, where nothing is',
  async (world: TFlowWorld, title: string, repository: string, folder: string) => {
    const { id } = await its(world).addWork(repository, title);
    await its(world).saysWorktreeWasIn(id, folder);
  },
);

When(
  'there is new work {string} of the repository in {string}',
  async (world: TFlowWorld, title: string, folder: string) => {
    await its(world).addWork(folder, title);
  },
);

When(
  'there is to be new work {string} of the repository in {string}, on the branch {string}',
  (world: TFlowWorld, title: string, folder: string, branch: string) =>
    its(world).tries(() => its(world).openedIn(folder).tools.worktrees.make({ title, branch })),
);

Then(
  'new work {string} of the repository in {string} would get the branch {string}',
  async (world: TFlowWorld, title: string, folder: string, branch: string) => {
    expect(await its(world).openedIn(folder).tools.worktrees.branchFor(title)).toBe(branch);
  },
);

Then(
  '{string} is on the branch {string}, in {string}',
  async (world: TFlowWorld, title: string, branch: string, folder: string) => {
    const worktree = await its(world).path(folder);
    expect(await its(world).workNow(title)).toMatchObject({ branch, worktree });
    expect(await its(world).git(folder, 'branch', '--show-current')).toBe(branch);
  },
);

// Several repositories, with their worktrees in one folder

/** The worktrees that several repositories got at the same moment, each with its keeper. */
class OneFolder {
  readonly made: { keeper: WorktreeKeeper; workspace: Workspace }[] = [];
}

When(
  'each of {string}, {string} and {string} has a worktree made for {string} at the same moment, all in the folder {string}',
  async (
    world: TFlowWorld,
    one: string,
    two: string,
    three: string,
    title: string,
    all: string,
  ) => {
    const directory = await its(world).path(all);
    const keepers = await Promise.all(
      [one, two, three].map(async (folder) => {
        const place = await its(world).path(folder);
        return new WorktreeKeeper(
          await Repository.open(new ChildProcessCommands(), place),
          directory,
        );
      }),
    );
    const makes = keepers.map(async (keeper) => ({
      keeper,
      workspace: await keeper.make({ title, branch: null }),
    }));
    world.its(OneFolder).made.push(...(await Promise.all(makes)));
  },
);

Then(
  'the three are in different places, and each is a worktree of its own repository',
  async (world: TFlowWorld) => {
    const { made } = world.its(OneFolder);
    expect(new Set(made.map(({ workspace }) => workspace.worktree)).size).toBe(3);
    for (const { keeper, workspace } of made) {
      expect(await keeper.fateOf(workspace.worktree)).toBe('ours');
    }
  },
);
