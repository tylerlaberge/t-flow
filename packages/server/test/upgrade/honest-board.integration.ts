import { existsSync } from 'node:fs';
import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

// A board that was kept for months has seen other settings, agents that went to a branch of their own,
// and worktrees that were deleted by hand. What can come along comes, and what cannot is said.

const test = base.extend<{ disk: Disk; board: OpenedBoard }>({
  disk: async ({}, use) => {
    const disk = await Disk.make();
    await use(disk);
    await disk.remove();
  },
  board: async ({ disk }, use) => {
    const board = await OpenedBoard.in(disk);
    await use(board);
    board.close();
  },
});

const oldBoardIn = (root: string) => new OldBoardFolder(join(root, '.git'));

describe('work whose board arrives', () => {
  test('has the issue it came from and its pull request as its links', async ({ disk, board }) => {
    const root = await disk.repository('switchyard');
    const onGitHub = 'https://github.com/quietloop/switchyard';
    const issue = { kind: 'issue', repository: 'quietloop/switchyard', number: 412 };
    oldBoardIn(root)
      .trusted()
      .work('w1', {
        source: JSON.stringify({ ...issue, url: `${onGitHub}/issues/412` }),
        pull_request: JSON.stringify({ number: 441, url: `${onGitHub}/pull/441`, state: 'open' }),
      })
      .work('w2')
      .close();

    await board.open(root);

    const [fromIssue, described] = board.works.all();
    expect(fromIssue?.source).toEqual({ kind: 'link', url: `${onGitHub}/issues/412` });
    expect(fromIssue?.links.map(({ name, url }) => [name, url])).toEqual([
      ['#412', `${onGitHub}/issues/412`],
      ['PR #441', `${onGitHub}/pull/441`],
    ]);
    expect(described).toMatchObject({ source: { kind: 'described' }, links: [] });
  });
});

describe('the worktree of work whose board arrives', () => {
  test('comes along from wherever the settings had it, and whatever its agent has checked out', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const at = (name: string) => join(disk.path, 'elsewhere', name);
    for (const name of ['own', 'other', 'detached', 'deleted']) {
      await disk.git(root, 'worktree', 'add', '--quiet', '-b', `tf/${name}`, at(name));
    }
    await disk.git(at('other'), 'checkout', '--quiet', '-b', 'a-branch-of-the-agent');
    await disk.git(at('detached'), 'checkout', '--quiet', '--detach');
    await rm(at('deleted'), { recursive: true });
    const old = oldBoardIn(root).trusted();
    for (const name of ['own', 'other', 'detached', 'deleted'])
      old.work(name, { worktree: at(name) });
    old.close();

    const { told } = await board.open(root);

    expect(board.works.all().map(({ id, worktree }) => [id, worktree])).toEqual([
      ['own', at('own')],
      ['other', at('other')],
      ['detached', at('detached')],
      ['deleted', at('deleted')],
    ]);
    expect(told).toEqual([expect.stringMatching(/^Moved the board .*: 4 pieces of work\.$/)]);
  });

  test('is told of by the name of the work, when it does not come along', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const plain = join(disk.path, 'plain');
    await mkdir(plain);
    const own = join(root, '.t-flow/worktrees/tf-own');
    await disk.git(root, 'worktree', 'add', '--quiet', '-b', 'tf/own', own);
    oldBoardIn(root)
      .trusted()
      .work('w1', { title: 'CSV export', worktree: plain })
      .work('w2', { title: 'Never had one', worktree: null })
      .work('w3', { title: 'The one that has it', worktree: own })
      .work('w4', { title: 'Escape \u001b[31mred\nand more', worktree: own })
      .close();

    const { told } = await board.open(root);

    expect(told.slice(1)).toEqual([
      '2 pieces of work came without the worktree they had, since what is there is not theirs: "CSV export", "Escape [31mred and more".',
    ]);
  });
});

describe('a board that arrived and is not whole, when the old one cannot be seen now', () => {
  test('stays, since it may be all there is, and the old one is not deleted when it is back', async ({
    disk,
  }) => {
    const root = await disk.repository('switchyard');
    oldBoardIn(root).trusted().work('w1').attachment('w1', 'f1', 'log.txt', 'ok\n').close();
    const first = await OpenedBoard.in(disk);
    await first.beCutOffBeforeReadingBack(root);
    first.close();
    // The disk with the old board goes, and comes back later.
    const kept = join(disk.path, 'kept');
    await cp(join(root, '.git/t-flow'), kept, { recursive: true });
    await rm(join(root, '.git/t-flow/t-flow.db'));
    await rm(join(disk.path, 'dana/.t-flow/files/f1'), { recursive: true });

    const second = await OpenedBoard.in(disk);
    expect(second.works.all()).toHaveLength(1);
    second.close();
    await cp(kept, join(root, '.git/t-flow'), { recursive: true });
    const board = await OpenedBoard.in(disk);
    const { told } = await board.open(root);

    expect(board.works.all()).toHaveLength(1);
    expect(told).toEqual([
      expect.stringContaining('T-Flow does not read .git/t-flow/t-flow.db'),
      expect.stringContaining('the board of an earlier version'),
    ]);
    expect(existsSync(join(root, '.git/t-flow/files/f1/log.txt'))).toBe(true);
    board.close();
  });
});

describe('a board that moves again, after what arrived was found not to be whole', () => {
  test('counts what it cost once', async ({ disk }) => {
    const root = await disk.repository('switchyard');
    oldBoardIn(root)
      .trusted()
      .work('w1')
      .attachment('w1', 'f1', 'log.txt', 'ok\n')
      .insert('usage', {
        work_id: 'w1',
        at: '2026-12-01T12:00:00.000Z',
        input_tokens: 10,
        output_tokens: 5,
        cost_usd: 0.5,
      })
      .close();
    const kept = join(disk.path, 'kept');
    await cp(join(root, '.git/t-flow'), kept, { recursive: true });
    const first = await OpenedBoard.in(disk);
    await first.beCutOffBeforeReadingBack(root);
    first.close();
    await cp(kept, join(root, '.git/t-flow'), { recursive: true });
    await rm(join(disk.path, 'dana/.t-flow/files/f1'), { recursive: true });

    const board = await OpenedBoard.in(disk);
    await board.open(root);

    expect(board.works.all()).toHaveLength(1);
    expect(board.usage.since('')).toEqual({ inputTokens: 10, outputTokens: 5, costUsd: 0.5 });
    board.close();
  });
});
