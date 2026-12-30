import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { OldBoardFolder } from '../../fakes/old-boards.js';
import { BoardByItself } from '../repositories/board-by-itself.js';

// The worktrees of a repository that is on a board by itself, and what becomes of them when the repository
// is moved. "Its" is of the work that the last such step was about.

const its = (world: TFlowWorld) => world.its(BoardByItself);

/** The title of the work that the last step was about. */
class LastWork {
  title = '';
}

/** A line of its own, as an editor writes it. */
Given(
  'somebody wrote {string} into the file {string} of the worktree of {string}',
  async (world: TFlowWorld, text: string, name: string, title: string) => {
    await appendFile(join(its(world).workBefore(title).worktree, name), `${text}\n`);
  },
);

Given(
  'somebody put a link in the place of {string} in {string}',
  async (world: TFlowWorld, place: string, folder: string) => {
    await its(world).link(`${folder}/${place}`, '.');
  },
);

Given(
  'work {string} of the repository in {string}, whose worktree is in {string}',
  async (world: TFlowWorld, title: string, repository: string, folder: string) => {
    const board = its(world);
    await board.addWork(repository, title);
    const branch = `tf/${folder}`;
    await board.git(repository, 'worktree', 'add', '-b', branch, await board.path(folder));
    await board.saysWorktreeIsIn(title, folder);
  },
);

Given(
  'the human has a worktree of the repository in {string} in {string}, which is no work of the board',
  async (world: TFlowWorld, repository: string, folder: string) => {
    const place = await its(world).path(folder);
    await its(world).git(repository, 'worktree', 'add', '-b', folder, place);
  },
);

Given(
  'work {string} of the repository in {string}, said to be in {string}, which is a worktree of the repository in {string}',
  async (world: TFlowWorld, title: string, repository: string, folder: string, other: string) => {
    const board = its(world);
    await board.git(other, 'worktree', 'add', '-b', folder, await board.path(folder));
    await board.addWork(repository, title);
    await board.saysWorktreeIsIn(title, folder);
  },
);

/**
 * Its repository had a worktree by the name that the one here has too, so that git would take the files
 * there for its own.
 */
Given(
  'work {string} of the repository in {string}, said to be in {string}, which was a worktree of a repository that is gone',
  async (world: TFlowWorld, title: string, repository: string, folder: string) => {
    const board = its(world);
    await board.addWork(repository, title);
    const link = await board.path(`${folder}/.git`);
    await mkdir(dirname(link), { recursive: true });
    const name = `tf-${title.toLowerCase()}`;
    expect(await board.git(repository, 'worktree', 'list')).toContain(`/${name} `);
    await writeFile(link, `gitdir: /deleted/.git/worktrees/${name}\n`);
    await board.saysWorktreeIsIn(title, folder);
  },
);

Then(
  'the worktree of {string} is said to be in {string}',
  async (world: TFlowWorld, title: string, folder: string) => {
    world.its(LastWork).title = title;
    const { worktree } = await its(world).workNow(title);
    expect(worktree).toBe(await its(world).path(folder));
  },
);

/** It is how git knows of which repository the files are. */
Then(
  'its file ".git", now in {string}, says what it said before',
  async (world: TFlowWorld, folder: string) => {
    const { link } = its(world).workBefore(world.its(LastWork).title);
    expect(await its(world).read(`${folder}/.git`)).toBe(link);
  },
);

Then(
  'T-Flow takes {string} for a worktree of the repository in {string}',
  async (world: TFlowWorld, folder: string, repository: string) => {
    const { worktrees } = its(world).openedIn(repository).tools;
    expect(await worktrees.fateOf(await its(world).path(folder))).toBe('ours');
  },
);

Then(
  'T-Flow does not take {string} for a worktree of the repository in {string}',
  async (world: TFlowWorld, folder: string, repository: string) => {
    const { worktrees } = its(world).openedIn(repository).tools;
    expect(await worktrees.fateOf(await its(world).path(folder))).toBe('not-ours');
  },
);

Then(
  'all that git finds changed in {string} is {string}',
  async (world: TFlowWorld, folder: string, changed: string) => {
    expect(await its(world).git(folder, 'status', '--porcelain')).toBe(changed);
  },
);

// Repositories that come with the board of an earlier version

Given(
  "a stranger's repository in {string}, which came with a board and work of its own",
  async (world: TFlowWorld, folder: string) => {
    await its(world).makeRepository(folder);
    new OldBoardFolder(await its(world).path(`${folder}/.git`)).work('theirs').close();
  },
);

/** By their titles, in the order in which they came. */
Then(
  'this work is of {string}, and none is of {string}:',
  async (world: TFlowWorld, id: string, other: string, table: DataTable) => {
    const { works } = await its(world).board();
    expect(works.ofRepository(id).map(({ title }) => [title])).toEqual(table.raw());
    expect(works.ofRepository(other)).toEqual([]);
  },
);
