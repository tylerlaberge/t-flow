import { rm } from 'node:fs/promises';
import { test as base, describe, expect } from 'vitest';
import { GivenLink } from '../../src/links/given-link.js';
import { LinkedRepositories } from '../../src/links/linked-repositories.js';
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

/** Puts a repository on the board that has these remotes, `origin` first. */
async function open(disk: Disk, board: OpenedBoard, name: string, remotes: string[]) {
  const root = await disk.repository(name);
  for (const [at, address] of remotes.entries()) {
    await disk.git(root, 'remote', 'add', at === 0 ? 'origin' : `other-${at}`, address);
  }
  await board.open(root);
  return root;
}

/** The ids of those on the board that the repository of a link is. */
async function find(board: OpenedBoard, link: string): Promise<string[]> {
  const there = GivenLink.read(link).repository;
  if (there === null) throw new Error(`${link} names no repository.`);
  const found = await new LinkedRepositories(board.repositories).find(there);
  return found.map(({ id }) => id);
}

const ISSUE = 'https://github.com/quietloop/ledger/issues/12';

describe('the repository of a link', () => {
  test('is known by any of its remotes, and by none that only begins like it', async ({
    disk,
    board,
  }) => {
    await open(disk, board, 'none', []);
    await open(disk, board, 'other', ['git@github.com:quietloop/ledger-2.git']);
    await open(disk, board, 'fork', [
      'git@github.com:dana/ledger.git',
      'https://dana:secret@github.com/quietloop/ledger.git',
    ]);

    expect(await find(board, ISSUE)).toEqual(['fork']);
  });

  test('is still known by the remote it had when its folder is gone', async ({ disk, board }) => {
    const root = await open(disk, board, 'ledger', ['git@github.com:quietloop/ledger.git']);
    await rm(root, { recursive: true });
    await board.repositories.lookAtAll();

    expect(await find(board, ISSUE)).toEqual(['ledger']);
  });

  test('on a GitLab of your own is known by its host and its whole path', async ({
    disk,
    board,
  }) => {
    await open(disk, board, 'ledger', ['ssh://git@git.acme.dev:2222/platform/billing/ledger.git']);

    const at = (path: string) => find(board, `https://git.acme.dev/${path}/-/issues/12`);
    expect(await at('platform/billing/ledger')).toEqual(['ledger']);
    expect(await at('billing/ledger')).toEqual([]);
  });
});
