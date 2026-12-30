import { rm } from 'node:fs/promises';
import { test as base, describe, expect } from 'vitest';
import { type ChangeAbout, ChangeGuard } from '../../src/repositories/change-guard.js';
import { workIn } from '../fakes/kept-work.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

// One repository of each kind, each with a piece of work: `ready` is trusted and there, `fresh` was
// never trusted, and `gone` was, and is deleted. What a request may change is a matter of the one it
// is about, and of no other.

const test = base.extend<{ answers: (about: ChangeAbout, on: string) => Promise<string> }>({
  answers: async ({}, use) => {
    const disk = await Disk.make();
    const board = await OpenedBoard.in(disk);
    for (const name of ['ready', 'fresh', 'gone']) {
      const { repository } = await board.open(await disk.repository(name));
      if (name !== 'fresh') await board.answers.trust(repository);
      await workIn(board, repository, name, { id: `in-${name}` });
    }
    await board.follow();
    await rm(`${disk.path}/gone`, { recursive: true });
    const guard = new ChangeGuard(board.repositories, board.works);
    await use((about, on) =>
      guard.check(about, { work: `in-${on}`, repository: on }).then(
        () => 'allowed',
        (error: { code?: string }) => error.code ?? String(error),
      ),
    );
    board.close();
    await disk.remove();
  },
});

describe('a request that changes something', () => {
  for (const { about, ready, fresh, gone } of [
    { about: 'work', ready: 'allowed', fresh: 'not_trusted', gone: 'repository_not_there' },
    { about: 'repository', ready: 'allowed', fresh: 'not_trusted', gone: 'repository_not_there' },
    { about: 'work-to-remove', ready: 'allowed', fresh: 'not_trusted', gone: 'allowed' },
    { about: 'anywhere', ready: 'allowed', fresh: 'allowed', gone: 'allowed' },
  ] as const) {
    test(`about ${about} asks the repository of that, and no other`, async ({ answers }) => {
      expect(await answers(about, 'ready')).toBe(ready);
      expect(await answers(about, 'fresh')).toBe(fresh);
      expect(await answers(about, 'gone')).toBe(gone);
    });
  }

  test('about work or a repository that is not on the board is refused', async ({ answers }) => {
    expect(await answers('work', 'nowhere')).toBe('not_found');
    expect(await answers('repository', 'nowhere')).toBe('unknown_repository');
  });
});
