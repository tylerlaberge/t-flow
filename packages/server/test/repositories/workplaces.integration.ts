import { rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { NotNow } from '../../src/agents/not-now.js';
import { workIn } from '../fakes/kept-work.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

const test = base.extend<{ disk: Disk; board: OpenedBoard }>({
  disk: async ({}, use) => {
    const disk = await Disk.make();
    await use(disk);
    await disk.remove();
  },
  board: async ({ disk }, use) => {
    const board = await OpenedBoard.in(disk);
    await board.follow();
    await use(board);
    board.close();
  },
});

async function trusted(disk: Disk, board: OpenedBoard) {
  const { repository } = await board.open(await disk.repository('switchyard'));
  return board.answers.trust(repository);
}

const NEVER_BEGUN = { agentReference: null };
const FAILED = { state: 'failed', failure: 'Something.' } as const;

describe('where an agent that is to start works', () => {
  test('is the worktree of its work, for as long as that is there', async ({ disk, board }) => {
    const work = await workIn(board, await trusted(disk, board), 'Bump Node');
    expect(await board.workplaces.forAgent(work.id)).toBe(work.worktree);

    await rm(work.worktree, { recursive: true });

    await expect(board.workplaces.forAgent(work.id)).rejects.toThrow(
      `Its worktree is gone: ${work.worktree}. Retry makes it anew from the branch tf/bump-node, with what was committed there.`,
    );
    expect(board.works.find(work.id)?.worktree).toBe(work.worktree);
  });

  test('is one made for it now, when no agent was ever on it and there is none', async ({
    disk,
    board,
  }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', NEVER_BEGUN);
    const { root } = repository.record;
    await disk.git(root, 'worktree', 'remove', work.worktree);
    await disk.git(root, 'branch', '-D', work.branch);
    await disk.git(root, 'commit', '--quiet', '--allow-empty', '--message', 'Go on');

    const worktree = await board.workplaces.forAgent(work.id);

    const baseCommit = await disk.git(root, 'rev-parse', 'HEAD');
    expect(board.works.find(work.id)).toMatchObject({ worktree, branch: work.branch, baseCommit });
    expect(await repository.tools.worktrees.fateOf(worktree)).toBe('ours');
  });

  test('is nowhere while its repository is not there: nothing is made then', async ({
    disk,
    board,
  }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', NEVER_BEGUN);
    await rename(repository.record.root, join(disk.path, 'away'));

    await expect(board.workplaces.forAgent(work.id)).rejects.toThrow(NotNow);
  });
});

describe('work at a gate, whose agent the human writes to', () => {
  test('has its worktree made anew for that, as failed work has for a Retry', async ({
    disk,
    board,
  }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', { state: 'waiting' });
    expect(await board.workplaces.toBeWrittenTo(work.id)).toEqual({ kind: 'there' });
    await rm(work.worktree, { recursive: true });

    const { worktree, branch, baseCommit } = work;
    expect(await board.workplaces.toBeWrittenTo(work.id)).toEqual({
      kind: 'anew',
      workspace: { worktree, branch, baseCommit },
      leftAt: null,
    });
    expect(await repository.tools.worktrees.fateOf(worktree)).toBe('ours');
  });

  test('is all that is looked at: other work says itself what is gone, and has Retry', async ({
    disk,
    board,
  }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', FAILED);
    await rm(work.worktree, { recursive: true });

    expect(await board.workplaces.toBeWrittenTo(work.id)).toEqual({ kind: 'there' });
    expect(await repository.tools.worktrees.fateOf(work.worktree)).toBe('gone');
  });

  test('is not told to use Retry, which there is none of at a gate', async ({ disk, board }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', { state: 'waiting' });
    await rm(work.worktree, { recursive: true });

    await expect(board.workplaces.forAgent(work.id)).rejects.toThrow(
      `Its worktree is gone: ${work.worktree}. It is made anew from the branch tf/bump-node, with what was committed there, once you write to its agent again.`,
    );
  });
});

describe('failed work that is tried again', () => {
  test('goes on where it was, or anew from its branch, or not at all', async ({ disk, board }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', FAILED);
    const { root } = repository.record;
    expect(await board.workplaces.toTryAgain(work.id)).toEqual({ kind: 'there' });

    await rm(work.worktree, { recursive: true });
    const { branch, baseCommit, worktree } = work;
    expect(await board.workplaces.toTryAgain(work.id)).toEqual({
      kind: 'anew',
      workspace: { branch, baseCommit, worktree },
      leftAt: null,
    });

    await disk.git(root, 'worktree', 'remove', worktree);
    await disk.git(root, 'branch', '-D', branch);
    expect(await board.workplaces.toTryAgain(work.id)).toEqual({
      kind: 'lost',
      why: `Its worktree is gone: ${worktree}. The branch ${branch} is gone too, so there is nothing to go on from.`,
    });
  });

  test('says where its branch is checked out, when that is in the developer’s own way', async ({
    disk,
    board,
  }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', FAILED);
    const { root } = repository.record;
    await disk.git(root, 'worktree', 'remove', work.worktree);
    await disk.git(root, 'checkout', '--quiet', work.branch);

    expect(await board.workplaces.toTryAgain(work.id)).toEqual({
      kind: 'lost',
      why: `Its worktree is gone: ${work.worktree}. The branch tf/bump-node is checked out in ${root}, and git has a branch in one worktree at a time.`,
    });
  });

  test('says what git says when it cannot be made', async ({ disk, board }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node', FAILED);
    await rm(work.worktree, { recursive: true });
    await writeFile(
      join(repository.record.gitFolder, 'refs/heads', work.branch),
      `${'0'.repeat(39)}1\n`,
    );

    const workplace = await board.workplaces.toTryAgain(work.id);

    expect(workplace.kind).toBe('lost');
    expect(workplace.kind === 'lost' && workplace.why).toMatch(
      /could not be made anew: git .*failed/,
    );
    expect(board.works.find(work.id)?.worktree).toBe(work.worktree);
  });

  test('is not looked at unless it has failed: nothing is made for a Retry that is refused', async ({
    disk,
    board,
  }) => {
    const repository = await trusted(disk, board);
    const work = await workIn(board, repository, 'Bump Node');
    await rm(work.worktree, { recursive: true });

    expect(await board.workplaces.toTryAgain(work.id)).toEqual({ kind: 'there' });
    expect(await repository.tools.worktrees.fateOf(work.worktree)).toBe('gone');
  });
});

describe('agents that an earlier server left at work', () => {
  test('are lost where their worktree is, and no others are', async ({ disk, board }) => {
    const repository = await trusted(disk, board);
    const there = await workIn(board, repository, 'There');
    const gone = await workIn(board, repository, 'Gone');
    const asks = await workIn(board, repository, 'Asks', { state: 'asking' });
    const waits = await workIn(board, repository, 'Waits', { state: 'waiting' });
    const never = await workIn(board, repository, 'Never', NEVER_BEGUN);
    for (const { worktree } of [gone, asks, waits, never]) await rm(worktree, { recursive: true });

    const lost = await board.workplaces.lostIn([repository.id]);

    expect([...lost.keys()].sort()).toEqual([gone.id, asks.id].sort());
    expect(lost.has(there.id)).toBe(false);
    expect(await board.workplaces.lostIn([])).toEqual(new Map());
  });
});
