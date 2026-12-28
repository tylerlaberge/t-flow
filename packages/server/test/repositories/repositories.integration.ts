import { execFile } from 'node:child_process';
import { chmod, cp, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { test as base, describe, expect } from 'vitest';
import { Refusal } from '../../src/errors/refusal.js';
import { BoardPermit } from '../../src/repositories/board-permit.js';
import { OldBoardFolder } from '../fakes/old-boards.js';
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

/** Opens a repository and says that it is trusted. */
async function trust(board: OpenedBoard, root: string) {
  const { repository } = await board.open(root);
  await board.repositories.trust(repository);
  return repository;
}

const standings = (board: OpenedBoard) =>
  board.repositories.all.map(({ id, standing }) => `${id} ${standing}`);

describe('a repository on the board', () => {
  test('is the copy that was trusted: a new clone in its place is another one', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    await trust(board, root);
    await rename(root, join(disk.path, 'away'));
    await disk.git(disk.path, 'clone', '--quiet', 'away', 'switchyard');

    await board.repositories.lookAtAll();
    await board.open(root);

    expect(standings(board)).toEqual(['switchyard not-there', 'switchyard-2 not-trusted']);
    expect(board.repositories.ready).toEqual([]);
  });

  test('is not another copy that was put in its place, though that has a mark of its own', async ({
    disk,
    board,
  }) => {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    await trust(board, mine);
    await trust(board, theirs);
    await rm(mine, { recursive: true });
    await cp(theirs, mine, { recursive: true });

    await board.repositories.lookAtAll();

    expect(standings(board)).toEqual(['mine not-there', 'theirs ready']);
  });

  test('is taken up once it is there again, and its agents were let go when it went', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    await trust(board, root);

    await rename(root, join(disk.path, 'away'));
    await board.repositories.lookAtAll();
    await board.repositories.lookAtAll();
    await rename(join(disk.path, 'away'), root);
    await board.repositories.lookAtAll();

    expect(board.told).toEqual(['up: ', 'up: switchyard', 'gone: switchyard', 'up: switchyard']);
  });

  test('is seen from its main checkout when the worktree it was opened in is gone', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const beside = join(disk.path, 'beside');
    await disk.git(root, 'worktree', 'add', '--quiet', beside);
    const repository = await trust(board, beside);
    expect(repository.shown.directory).toBe(beside);

    await rm(beside, { recursive: true });
    await board.repositories.lookAtAll();

    expect(repository.shown).toMatchObject({ directory: root, standing: 'ready' });
  });

  test('is never seen from the worktree of an agent, whoever types t-flow start in it', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const repository = await trust(board, root);
    const { worktree } = await repository.tools.worktrees.make({
      title: 'Bump Node',
      issue: null,
      branch: null,
    });

    const { repository: again } = await board.open(worktree);

    expect(again).toBe(repository);
    expect(repository.shown.directory).toBe(root);
  });

  test('is one repository, however the letters of its folder are typed', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('Switchyard');
    const typed = join(disk.path, 'switchyard');
    const isOneFolder = await writeFile(join(typed, 'same'), '').then(
      () => true,
      () => false,
    );

    await board.open(root);
    if (isOneFolder) await board.open(typed);

    expect(standings(board)).toEqual(['Switchyard not-trusted']);
  });

  test('gives new trust one mark, though it is said twice at the same moment', async ({
    disk,
    board,
  }) => {
    const { repository } = await board.open(await disk.repository('switchyard'));

    await Promise.all([
      board.repositories.trust(repository),
      board.repositories.trust(repository),
      board.repositories.trust(repository),
    ]);
    await board.repositories.lookAtAll();

    expect(standings(board)).toEqual(['switchyard ready']);
    expect(board.told).toEqual(['up: ', 'up: switchyard']);
  });
});

describe('a passing error', () => {
  test('is not taken for another copy: the repository is not put on the board twice', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const repository = await trust(board, root);
    const mark = join(root, '.git/t-flow/mark');
    await chmod(mark, 0o000);

    await expect(board.open(root)).rejects.toThrow('mark');
    await board.repositories.lookAtAll();
    expect(standings(board)).toEqual(['switchyard ready']);
    await chmod(mark, 0o600);

    expect((await board.open(root)).repository).toBe(repository);
    expect(board.told).toEqual(['up: ', 'up: switchyard']);
  });

  test('is not taken for a repository that had no board: that would be left behind', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const old = new OldBoardFolder(join(root, '.git')).trusted().work('w1').close();
    await chmod(old.folder, 0o000);

    await expect(board.open(root)).rejects.toThrow();
    expect(standings(board)).toEqual([]);
    await chmod(old.folder, 0o700);
    await board.open(root);

    expect(board.works.all()).toHaveLength(1);
  });
});

describe('a repository with something that only looks like a file', () => {
  test('is opened without waiting for it, and what T-Flow writes there is a file', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    await mkdir(join(root, '.t-flow'));
    await promisify(execFile)('mkfifo', [join(root, '.t-flow/.gitignore')]);
    await mkdir(join(root, '.git/t-flow'));
    await promisify(execFile)('mkfifo', [join(root, '.git/t-flow/mark')]);

    await board.open(root);
    await board.repositories.lookAtAll();

    expect(standings(board)).toEqual(['switchyard not-trusted']);
    expect(await readFile(join(root, '.t-flow/.gitignore'), 'utf8')).toBe('state/\nworktrees/\n');
  }, 5_000);
});

describe('a folder whose .git leads into a repository of the developer’s', () => {
  test('is none of its checkouts: that repository is still seen from its own', async ({
    disk,
    board,
  }) => {
    const mine = await disk.repository('mine');
    const repository = await trust(board, mine);
    const theirs = join(disk.path, 'theirs');
    await mkdir(theirs);
    await writeFile(join(theirs, '.git'), `gitdir: ${join(mine, '.git')}\n`);

    await board.open(theirs);

    expect(repository.shown.directory).toBe(mine);
    expect(standings(board)).toEqual(['mine ready']);
  });
});

describe('a disk that does not answer', () => {
  test('for a few seconds fails no agent that was to start: it starts once the disk is back', async ({
    disk,
    board,
  }) => {
    const slow = await trust(board, await disk.repository('slow'));
    const { worktree } = await slow.tools.worktrees.make({
      title: 'Bump Node',
      issue: null,
      branch: null,
    });
    const works = { find: () => ({ repository: slow.id }) as never };
    const permit = new BoardPermit(board.repositories, works);
    const answers = slow.isTheCopyAtItsPlace.bind(slow);
    const answersAt = performance.now() + 4_500;
    slow.isTheCopyAtItsPlace = async () => {
      await sleep(Math.max(0, answersAt - performance.now()));
      return answers();
    };

    const [isReady] = await Promise.all([
      board.repositories.isReady(slow.id),
      permit.toWorkOn({ work: 'w1', worktree }),
    ]);

    expect(isReady).toBe(true);
    expect(performance.now()).toBeGreaterThan(answersAt);
  }, 15_000);

  test('holds up neither the others nor its own agents, and takes nothing new meanwhile', async ({
    disk,
    board,
  }) => {
    const slow = await trust(board, await disk.repository('slow'));
    const other = await trust(board, await disk.repository('other'));
    // As a network drive does that lost its network: it says nothing at all.
    slow.isTheCopyAtItsPlace = () => new Promise(() => {});
    const before = [...board.told];

    const asked = performance.now();
    await board.repositories.lookAtAll();
    await expect(board.repositories.mustBeReady(slow)).rejects.toThrow(Refusal);
    await board.repositories.mustBeReady(other);

    expect(performance.now() - asked).toBeLessThan(6_000);
    expect(board.told).toEqual(before);
    expect(standings(board)).toEqual(['slow ready', 'other ready']);
  }, 10_000);
});

describe('whose work is shown as it stands', () => {
  test('is that of what is trusted and there. While nothing is, it is that of the rest', async ({
    disk,
    board,
  }) => {
    await board.open(await disk.repository('first'));
    const second = await disk.repository('second');
    await board.open(second);
    expect(board.repositories.notOnHold).toEqual(['first', 'second']);

    await trust(board, second);
    expect(board.repositories.notOnHold).toEqual(['second']);

    await rm(second, { recursive: true });
    await board.repositories.lookAtAll();
    expect(board.repositories.notOnHold).toEqual(['first']);
  });
});

describe('two folders whose names differ in nothing but their letters’ case', () => {
  test('get two ids that no disk takes for one: agents read the files of their own alone', async ({
    disk,
    board,
  }) => {
    for (const name of ['a/App', 'b/app', 'c/APP', 'd/Straße', 'e/STRASSE']) {
      await board.open(await disk.repository(name));
    }

    const ids = board.repositories.all.map(({ id }) => id);

    expect(ids).toEqual(['App', 'app-2', 'APP-3', 'Straße', 'STRASSE-2']);
    const folders = ids.map((id) => board.files.openFor(id));
    const places = await Promise.all(folders.map(async (folder) => (await stat(folder)).ino));
    expect(new Set(places).size).toBe(5);
  });
});

describe('a folder with no words for a name in it', () => {
  test('still has an id that is one word in an address', async ({ disk, board }) => {
    const roots = ['my repo!', '...', 'möbel', 'a&b=c'];
    for (const name of roots) await board.open(await disk.repository(name));

    const ids = board.repositories.all.map(({ id }) => id);

    expect(ids).toEqual(['my-repo-', 'repository', 'möbel', 'a-b-c']);
    await mkdir(join(disk.path, ids[1] ?? ''));
  });
});
