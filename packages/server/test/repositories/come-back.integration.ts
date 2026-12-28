import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import type { RepositoryOnBoard } from '../../src/repositories/repository-on-board.js';
import { workIn } from '../fakes/kept-work.js';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

const REMOTE = 'git@github.com:quietloop/switchyard.git';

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

const standings = (board: OpenedBoard) =>
  board.repositories.all.map(({ id, standing }) => `${id} ${standing}`);

const markIn = (root: string) => join(root, '.git/t-flow/mark');

/** A repository with a remote, at this place. */
async function repositoryAt(disk: Disk, name: string, remote: string | null = REMOTE) {
  const root = await disk.repository(name);
  if (remote !== null) await disk.git(root, 'remote', 'add', 'origin', remote);
  return root;
}

/** One that the human trusts, on the board. */
async function trusted(disk: Disk, board: OpenedBoard, name: string, remote?: string | null) {
  const { repository } = await board.open(await repositoryAt(disk, name, remote));
  return board.answers.trust(repository);
}

/** One that was trusted and has work, and whose copy is gone. */
async function deleted(disk: Disk, board: OpenedBoard, name: string, works = 1) {
  const known = await trusted(disk, board, name);
  for (let nth = 0; nth < works; nth += 1) await workIn(board, known, `${name} ${nth}`);
  await rm(known.record.root, { recursive: true });
  await board.repositories.lookAtAll();
  return known;
}

const mayBe = (board: OpenedBoard, newcomer: RepositoryOnBoard) =>
  board.offers.knownAs(newcomer)?.id ?? null;

describe('a new copy of a repository', () => {
  test('may be one the human trusted, and never one they did not: that may be a stranger’s', async ({
    disk,
    board,
  }) => {
    await deleted(disk, board, 'mine/switchyard', 0);
    const theirs = await repositoryAt(disk, 'theirs/switchyard');
    // It came with a board of its own, whose work waits for an agent to do as it says.
    new OldBoardFolder(join(theirs, '.git')).work('theirs').close();
    await board.open(theirs);
    await rm(theirs, { recursive: true });
    await board.repositories.lookAtAll();

    const { repository } = await board.open(await repositoryAt(disk, 'new/switchyard'));

    expect(standings(board)).toEqual([
      'switchyard not-there',
      'switchyard-2 not-there',
      'switchyard-3 not-trusted',
    ]);
    expect(mayBe(board, repository)).toBe('switchyard');
  });

  test('may be the one that was at its place, or else the one where most is unfinished', async ({
    disk,
    board,
  }) => {
    await deleted(disk, board, 'one', 1);
    await deleted(disk, board, 'two', 3);
    await deleted(disk, board, 'three', 0);

    const { repository: elsewhere } = await board.open(await repositoryAt(disk, 'new'));
    const { repository: atItsPlace } = await board.open(await repositoryAt(disk, 'one'));

    expect(mayBe(board, elsewhere)).toBe('two');
    expect(mayBe(board, atItsPlace)).toBe('one');
    expect(board.offers.knownAs(atItsPlace)).toMatchObject({
      name: 'quietloop/switchyard',
      directory: join(disk.path, 'one'),
      unfinished: 1,
    });
  });

  test('is none of them when it brought work of its own: that is not mixed with another’s', async ({
    disk,
    board,
  }) => {
    await deleted(disk, board, 'mine');
    const theirs = await repositoryAt(disk, 'theirs');
    new OldBoardFolder(join(theirs, '.git')).work('theirs').close();

    const { repository } = await board.open(theirs);

    expect(mayBe(board, repository)).toBeNull();
    await expect(board.answers.trustAs(repository, 'mine')).rejects.toThrow('does not take');
    expect(board.rows('trust').map(({ repository: id }) => id)).toEqual(['mine']);
  });

  test('may be one that never had a remote only at its place, and when it has none either', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard', null);
    await rm(known.record.root, { recursive: true });
    await board.repositories.lookAtAll();

    const { repository: elsewhere } = await board.open(await repositoryAt(disk, 'new', null));
    const { repository: other } = await board.open(await repositoryAt(disk, 'switchyard'));
    expect([mayBe(board, elsewhere), mayBe(board, other)]).toEqual([null, null]);

    await disk.git(other.record.root, 'remote', 'remove', 'origin');
    expect((await board.open(other.record.root)).repository).toBe(other);
    expect(mayBe(board, other)).toBe('switchyard');
  });

  test('may be one that got its remote long after T-Flow was opened in it', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard', null);
    const { root } = known.record;
    await disk.git(root, 'remote', 'add', 'origin', REMOTE);
    await board.repositories.readNames();
    expect(known.shown.name).toBe('quietloop/switchyard');
    await rm(root, { recursive: true });
    await board.repositories.readNames();
    await board.repositories.lookAtAll();

    const { repository } = await board.open(await repositoryAt(disk, 'new'));

    expect(mayBe(board, repository)).toBe('switchyard');
  });

  test('is not said to be one whose disk may only be slow, nor taken for it', async ({
    disk,
    board,
  }) => {
    const slow = await trusted(disk, board, 'slow');
    slow.isTheCopyAtItsPlace = () => new Promise(() => {});
    const { repository } = await board.open(await repositoryAt(disk, 'new'));
    await board.repositories.lookAtAll();

    expect(mayBe(board, repository)).toBeNull();
    await expect(board.answers.trustAs(repository, 'slow')).rejects.toThrow('does not take');
  }, 20_000);
});

describe('the answer that a new copy is one of the board', () => {
  test('gives it all that one had, and nothing before it', async ({ disk, board }) => {
    const known = await deleted(disk, board, 'switchyard', 2);
    const { repository } = await board.open(await repositoryAt(disk, 'new'));
    expect(board.works.ofRepository(repository.id)).toEqual([]);
    expect(existsSync(markIn(repository.record.root))).toBe(false);

    const answered = await board.answers.trustAs(repository, 'switchyard');

    expect(answered).toBe(known);
    expect(standings(board)).toEqual(['switchyard ready']);
    expect(known.shown.directory).toBe(join(disk.path, 'new'));
    expect(board.works.ofRepository('switchyard')).toHaveLength(2);
    expect(board.rows('repositories').map(({ id }) => id)).toEqual(['switchyard']);
    expect(board.told.at(-1)).toBe('up: switchyard');
  });

  test('is believed of the copy that is there when it comes, not of the one that was shown', async ({
    disk,
    board,
  }) => {
    await deleted(disk, board, 'switchyard');
    const place = await repositoryAt(disk, 'new');
    const { repository } = await board.open(place);
    expect(mayBe(board, repository)).toBe('switchyard');

    await rm(place, { recursive: true });
    await repositoryAt(disk, 'new', 'git@github.com:somebody/else.git');
    const answer = board.answers.trustAs(repository, 'switchyard');

    await expect(answer).rejects.toThrow('does not take this repository');
    expect(standings(board)).toEqual(['switchyard not-there', 'new not-trusted']);
    expect(existsSync(markIn(place))).toBe(false);
  });

  test('is not believed once the copy that was gone is at its place again', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const away = join(disk.path, 'unplugged');
    await rename(known.record.root, away);
    const { repository } = await board.open(await repositoryAt(disk, 'new'));
    await board.repositories.lookAtAll();
    expect(mayBe(board, repository)).toBe('switchyard');

    await rename(away, known.record.root);
    const answer = board.answers.trustAs(repository, 'switchyard');

    await expect(answer).rejects.toThrow('not as it was');
    expect(existsSync(markIn(repository.record.root))).toBe(false);
    // The question is another one at once: it names none any more.
    expect(standings(board)).toEqual(['switchyard ready', 'new not-trusted']);
    expect(mayBe(board, repository)).toBeNull();
  });

  test('is for one copy alone, though two are said to be it at the same moment', async ({
    disk,
    board,
  }) => {
    await deleted(disk, board, 'switchyard');
    const copies = [
      (await board.open(await repositoryAt(disk, 'one'))).repository,
      (await board.open(await repositoryAt(disk, 'two'))).repository,
    ];

    const answers = await Promise.allSettled(
      copies.map((copy) => board.answers.trustAs(copy, 'switchyard')),
    );

    expect(answers.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(standings(board).map((said) => said.split(' ')[1])).toEqual(['ready', 'not-trusted']);
    expect(board.rows('trust')).toHaveLength(1);
  });

  test('and the other answer, given at the same moment, are not both taken', async ({
    disk,
    board,
  }) => {
    const known = await deleted(disk, board, 'switchyard');
    const { repository } = await board.open(await repositoryAt(disk, 'new'));

    const [same, another, again] = await Promise.allSettled([
      board.answers.trustAs(repository, 'switchyard'),
      board.answers.trust(repository),
      board.open(join(disk.path, 'new')),
    ]);
    await board.repositories.lookAtAll();

    expect([same.status, another.status]).toEqual(['fulfilled', 'rejected']);
    expect(standings(board)).toEqual(['switchyard ready']);
    // Whoever types t-flow start there meanwhile is shown the repository that it is.
    expect(again.status === 'fulfilled' && again.value.repository).toBe(known);
  });

  test('leaves everything as it was when it cannot be kept', async ({ disk, board }) => {
    const known = await deleted(disk, board, 'switchyard');
    const { repository } = await board.open(await repositoryAt(disk, 'new'));
    const before = [board.rows('repositories'), board.rows('trust'), board.rows('work')];
    board.database.execute(`CREATE TEMP TRIGGER full BEFORE INSERT ON trust
      BEGIN SELECT RAISE(ABORT, 'the disk is full'); END;`);

    await expect(board.answers.trustAs(repository, 'switchyard')).rejects.toThrow('disk is full');

    expect([board.rows('repositories'), board.rows('trust'), board.rows('work')]).toEqual(before);
    board.database.execute('DROP TRIGGER full');
    await board.repositories.lookAtAll();
    expect(standings(board)).toEqual(['switchyard not-there', 'new not-trusted']);
    expect(await board.answers.trustAs(repository, 'switchyard')).toBe(known);
  });

  test('makes a stranger of the old copy, should that turn up again', async ({ disk, board }) => {
    const known = await trusted(disk, board, 'switchyard');
    const old = known.record.root;
    await rename(old, join(disk.path, 'unplugged'));
    const { repository } = await board.open(await repositoryAt(disk, 'new'));
    await board.repositories.lookAtAll();
    await board.answers.trustAs(repository, 'switchyard');

    await rename(join(disk.path, 'unplugged'), old);
    await board.open(old);

    expect(standings(board)).toEqual(['switchyard ready', 'switchyard-2 not-trusted']);
    expect(known.shown.directory).toBe(join(disk.path, 'new'));
    expect(mayBe(board, board.repositories.all[1] ?? known)).toBeNull();
  });
});

// A Mac's disk takes a folder for the same however its letters are typed. And whoever moves a folder may
// leave a link in its place. The human trusted what is at that place, and it still is.
describe('a repository whose place is called something else now', () => {
  /** Renames the folder of `Switchyard`, and gives what it is called then. */
  const ways = {
    'by the case of its letters alone': async (root: string) => {
      const now = join(dirname(root), 'switchyard');
      await rename(root, now);
      return now;
    },
    'since a link leads to where it was moved': async (root: string) => {
      const now = join(dirname(root), 'elsewhere');
      await rename(root, now);
      await symlink(now, root);
      return now;
    },
  };

  /** Whether the disk takes two names for one that differ in the case of their letters. */
  const ignoresCase = (disk: Disk) => existsSync(disk.path.toUpperCase());

  for (const [how, callAnew] of Object.entries(ways)) {
    describe(how, () => {
      const isOnlyOnSome = callAnew === ways['by the case of its letters alone'];

      test('is trusted there as it was, and its agents go on in their worktrees', async ({
        disk,
        board,
        skip,
      }) => {
        skip(isOnlyOnSome && !ignoresCase(disk), 'This disk tells letters by their case.');
        const known = await trusted(disk, board, 'Switchyard');
        const work = await workIn(board, known, 'Bump Node');

        const root = await callAnew(known.record.root);
        await board.repositories.lookAtAll();

        expect(standings(board)).toEqual(['Switchyard ready']);
        expect(board.told.filter((told) => told.startsWith('gone'))).toEqual([]);
        expect(known.shown.directory).toBe(root);
        expect(known.trust.isGiven).toBe(true);
        const worktree = join(root, '.t-flow/worktrees/tf-bump-node');
        expect(board.works.find(work.id)?.worktree).toBe(worktree);
        expect(await board.workplaces.forAgent(work.id)).toBe(worktree);
      });

      test('is not put on the board twice, when T-Flow is opened there at once', async ({
        disk,
        board,
        skip,
      }) => {
        skip(isOnlyOnSome && !ignoresCase(disk), 'This disk tells letters by their case.');
        const known = await trusted(disk, board, 'Switchyard');

        const { repository } = await board.open(await callAnew(known.record.root));

        expect(repository).toBe(known);
        expect(standings(board)).toEqual(['Switchyard ready']);
      });

      test('is found so by a server that starts', async ({ disk, skip }) => {
        skip(isOnlyOnSome && !ignoresCase(disk), 'This disk tells letters by their case.');
        const before = await OpenedBoard.in(disk);
        await before.follow();
        const known = await trusted(disk, before, 'Switchyard');
        const work = await workIn(before, known, 'Bump Node');
        before.close();
        const root = await callAnew(known.record.root);

        const next = await OpenedBoard.in(disk);
        try {
          await next.follow();
          expect(standings(next)).toEqual(['Switchyard ready']);
          expect(await next.workplaces.lostIn(['Switchyard'])).toEqual(new Map());
          expect(next.works.find(work.id)?.worktree).toContain(root);
        } finally {
          next.close();
        }
      });
    });
  }

  test('and was never trusted, is one repository all the same, and still not trusted', async ({
    disk,
    board,
    skip,
  }) => {
    skip(!ignoresCase(disk), 'This disk tells letters by their case.');
    const { repository } = await board.open(await repositoryAt(disk, 'Switchyard'));

    const root = await ways['by the case of its letters alone'](repository.record.root);
    const { repository: again } = await board.open(root);

    expect(again).toBe(repository);
    expect(standings(board)).toEqual(['Switchyard not-trusted']);
    expect(repository.shown.directory).toBe(root);
  });

  test('is not called by the name of another on the board, though a link leads there', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const { repository } = await board.open(await repositoryAt(disk, 'ledger', null));
    const { root } = repository.record;
    await rm(root, { recursive: true });
    await symlink(known.record.root, root);

    await board.repositories.lookAtAll();

    expect(repository.shown.directory).toBe(root);
    expect((await board.open(root)).repository).toBe(known);
    expect(known.standing).toBe('ready');
  });

  test('gets one worktree when its work is retried, and not one more each time', async ({
    disk,
    board,
    skip,
  }) => {
    skip(!ignoresCase(disk), 'This disk tells letters by their case.');
    const known = await trusted(disk, board, 'Switchyard');
    const { worktree } = await workIn(board, known, 'Bump Node');
    await ways['by the case of its letters alone'](known.record.root);
    await board.repositories.lookAtAll();
    const { record, tools } = known;
    const gone = { branch: 'tf/bump-node', worktree: worktree.replace(/Switchyard/, 'switchyard') };
    await rm(worktree, { recursive: true });

    const anew = await tools.worktrees.anew({ ...gone, baseCommit: '' }, false);

    expect(anew?.worktree).toBe(gone.worktree);
    const listed = await disk.git(record.root, 'worktree', 'list', '--porcelain');
    expect(listed.match(/^worktree /gm)).toHaveLength(2);
  });
});

describe('a repository whose folder was moved', () => {
  test('is known by its mark. Nothing in it is changed before it is trusted there', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const work = await workIn(board, known, 'Bump Node');
    await writeFile(join(work.worktree, 'notes.txt'), 'Not committed yet.\n');
    const root = join(disk.path, 'archive/switchyard');
    await mkdir(dirname(root));
    await rename(known.record.root, root);
    const link = join(root, '.t-flow/worktrees/tf-bump-node/.git');
    const before = await readFile(link, 'utf8');

    const { repository } = await board.open(root);
    expect(repository).toBe(known);
    expect(standings(board)).toEqual(['switchyard not-trusted']);
    expect(repository.trust.isGiven).toBe(false);
    expect(await readFile(link, 'utf8')).toBe(before);
    expect(board.works.find(work.id)?.worktree).toBe(work.worktree);

    await board.answers.trust(repository);

    const place = join(root, '.t-flow/worktrees/tf-bump-node');
    expect(standings(board)).toEqual(['switchyard ready']);
    expect(board.works.find(work.id)?.worktree).toBe(place);
    expect(await known.tools.worktrees.fateOf(place)).toBe('ours');
    expect(await disk.git(place, 'status', '--porcelain')).toBe('?? notes.txt');
  });

  test('has its worktrees outside of it with it too, and none of another repository', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const other = await trusted(disk, board, 'ledger', null);
    const [mine, theirs, own] = ['mine', 'theirs', 'own'].map((name) => join(disk.path, name));
    if (!mine || !theirs || !own) throw new Error('unreachable');
    await disk.git(known.record.root, 'worktree', 'add', '--quiet', '-b', 'tf/mine', mine);
    await disk.git(other.record.root, 'worktree', 'add', '--quiet', '-b', 'tf/theirs', theirs);
    // The developer's own, which is no work of the board.
    await disk.git(known.record.root, 'worktree', 'add', '--quiet', '-b', 'own', own);
    const work = await workIn(board, known, 'One');
    const wrong = await workIn(board, known, 'Two');
    board.works.keepWorktree(work.id, mine);
    board.works.keepWorktree(wrong.id, theirs);
    const before = await readFile(join(theirs, '.git'), 'utf8');
    // Of a repository that was deleted, by a name that this one has a worktree of too: git would take it.
    const lost = await workIn(board, known, 'Three');
    const stray = join(disk.path, 'stray/tf-three');
    const link = 'gitdir: /deleted/.git/worktrees/tf-three\n';
    await mkdir(stray, { recursive: true });
    await writeFile(join(stray, '.git'), link);
    board.works.keepWorktree(lost.id, stray);

    const root = join(disk.path, 'moved');
    await rename(known.record.root, root);
    await board.answers.trust((await board.open(root)).repository);

    expect(await known.tools.worktrees.fateOf(mine)).toBe('ours');
    expect(board.works.find(wrong.id)?.worktree).toBe(theirs);
    expect(await known.tools.worktrees.fateOf(theirs)).toBe('not-ours');
    expect(await readFile(join(theirs, '.git'), 'utf8')).toBe(before);
    expect(board.works.find(lost.id)?.worktree).toBe(stray);
    expect(await readFile(join(stray, '.git'), 'utf8')).toBe(link);
    // git mends all that are of the repository, as the developer would have it do after moving it.
    expect(await known.tools.worktrees.fateOf(own)).toBe('ours');
  });

  test('is itself wherever the human trusted it: a copy of the folder is another repository', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const copy = join(disk.path, 'copy');
    await cp(known.record.root, copy, { recursive: true });

    await board.open(copy);
    expect(standings(board)).toEqual(['switchyard ready', 'copy not-trusted']);

    // The disk with the first one is unplugged, and the copy is taken for it. Then it is back.
    const away = join(disk.path, 'unplugged');
    await rename(known.record.root, away);
    await board.repositories.lookAtAll();
    await board.open(copy);
    expect(standings(board)).toEqual(['switchyard not-trusted']);
    expect(known.shown.directory).toBe(copy);

    await rename(away, join(disk.path, 'switchyard'));
    await board.open(join(disk.path, 'switchyard'));
    expect(standings(board)).toEqual(['switchyard ready']);
    expect(known.shown.directory).toBe(join(disk.path, 'switchyard'));
  });

  test('is known once its old disk has been silent for long, and holds up no start until then', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const work = await workIn(board, known, 'Bump Node');
    const moved = join(disk.path, 'moved');
    await rename(known.record.root, moved);
    const next = await OpenedBoard.in(disk);
    const [old] = next.repositories.all;
    if (!old) throw new Error('It is on the board.');
    // As a network drive does that lost its network, until that is back.
    let isThere: (answer: boolean) => void = () => {};
    const silence = new Promise<boolean>((resolve) => {
      isThere = resolve;
    });
    old.isTheCopyAtItsPlace = () => silence;

    await next.open(moved);
    await next.follow();
    expect(standings(next)).toEqual(['switchyard not-there', 'moved not-trusted']);
    // Nothing is known of a disk that is silent, and so not that its repository is gone.
    expect(next.offers.knownAs(next.repositories.all[1] ?? old)).toBeNull();
    await expect(next.open(moved)).rejects.toThrow('does not answer now. Try again in a minute');

    isThere(false);
    await next.repositories.lookAtAll();
    old.isTheCopyAtItsPlace = async () => old.record.root === moved;
    expect((await next.open(moved)).repository).toBe(old);
    expect(standings(next)).toEqual(['switchyard not-trusted']);
    expect(next.works.find(work.id)?.repository).toBe('switchyard');
    next.close();
  }, 15_000);

  test('is not put in two places, when the human says it is another copy as it is opened', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const { repository } = await board.open(await repositoryAt(disk, 'new'));
    const moved = join(disk.path, 'moved');
    await rename(known.record.root, moved);
    await board.repositories.lookAtAll();

    const [answer, opened] = await Promise.allSettled([
      board.answers.trustAs(repository, 'switchyard'),
      board.open(moved),
    ]);
    await board.repositories.lookAtAll();

    // Whichever comes first, it is at one place, and is what the board says it is there.
    const isHere = answer.status === 'fulfilled';
    expect(isHere || opened.status === 'fulfilled').toBe(true);
    expect(known.shown).toMatchObject(
      isHere
        ? { directory: join(disk.path, 'new'), standing: 'ready' }
        : { directory: moved, standing: 'not-trusted' },
    );
  });

  test('goes nowhere while T-Flow refuses to open it there', async ({ disk, board }) => {
    const known = await trusted(disk, board, 'switchyard');
    const root = join(disk.path, 'moved');
    await rename(known.record.root, root);
    await symlink(disk.path, join(root, '.t-flow/worktrees'));

    await expect(board.open(root)).rejects.toThrow('symbolic link');

    expect(known.shown.directory).toBe(join(disk.path, 'switchyard'));
    expect(board.rows('repositories')).toHaveLength(1);
  });

  test('is trusted there by the mark it has, so that a kill in between loses nothing', async ({
    disk,
    board,
  }) => {
    const known = await trusted(disk, board, 'switchyard');
    const mark = await readFile(markIn(known.record.root), 'utf8');
    const root = join(disk.path, 'moved');
    await rename(known.record.root, root);
    const { repository } = await board.open(root);
    board.database.execute(`CREATE TEMP TRIGGER killed BEFORE INSERT ON trust
      BEGIN SELECT RAISE(ABORT, 'killed'); END;`);

    await expect(board.answers.trust(repository)).rejects.toThrow('killed');
    board.database.execute('DROP TRIGGER killed');
    await board.repositories.lookAtAll();

    expect(await readFile(markIn(root), 'utf8')).toBe(mark);
    expect(standings(board)).toEqual(['switchyard not-trusted']);
    await board.answers.trust(repository);
    expect(standings(board)).toEqual(['switchyard ready']);
  });
});

describe('a repository whose folder was moved before there was one board', () => {
  /** A board of an earlier version, with work in a worktree of its own that has a file nobody committed. */
  async function earlier(disk: Disk) {
    const root = await repositoryAt(disk, 'switchyard');
    const worktree = join(root, '.t-flow/worktrees/tf-bump-node');
    await disk.git(root, 'worktree', 'add', '--quiet', '-b', 'tf/bump-node', worktree);
    await writeFile(join(worktree, 'notes.txt'), 'Not committed yet.\n');
    new OldBoardFolder(join(root, '.git'))
      .trusted()
      .work('w1', { branch: 'tf/bump-node', worktree })
      .close();
    return { root, worktree };
  }

  test('has the worktrees that moved along again, once the human trusts it there', async ({
    disk,
    board,
  }) => {
    const { root: before, worktree } = await earlier(disk);
    const root = join(disk.path, 'moved');
    await rename(before, root);
    const place = join(root, '.t-flow/worktrees/tf-bump-node');
    const link = await readFile(join(place, '.git'), 'utf8');

    const { repository } = await board.open(root);
    expect(repository.standing).toBe('not-trusted');
    expect(board.works.find('w1')?.worktree).toBe(worktree);
    expect(await readFile(join(place, '.git'), 'utf8')).toBe(link);

    await board.answers.trust(repository);

    expect(board.works.find('w1')?.worktree).toBe(place);
    expect(await repository.tools.worktrees.fateOf(place)).toBe('ours');
    expect(await disk.git(place, 'status', '--porcelain')).toBe('?? notes.txt');
  });

  test('takes nothing that git does not have as that very worktree', async ({ disk, board }) => {
    const { root: before, worktree } = await earlier(disk);
    const root = join(disk.path, 'moved');
    await rename(before, root);
    const place = join(root, '.t-flow/worktrees/tf-bump-node');
    const { repository } = await board.open(root);
    // What git has under this name by now is of a worktree that was somewhere else.
    await writeFile(join(root, '.git/worktrees/tf-bump-node/gitdir'), '/elsewhere/.git\n');
    const link = await readFile(join(place, '.git'), 'utf8');

    await board.answers.trust(repository);

    expect(board.works.find('w1')?.worktree).toBe(worktree);
    expect(await readFile(join(place, '.git'), 'utf8')).toBe(link);
  });

  test('lays no hand on a worktree of another repository, though its board names that', async ({
    disk,
    board,
  }) => {
    const { root: mine, worktree } = await earlier(disk);
    const theirs = await repositoryAt(disk, 'theirs');
    // A stranger's folder says that this worktree was one of its own.
    await mkdir(join(theirs, '.git/worktrees'));
    await cp(
      join(mine, '.git/worktrees/tf-bump-node'),
      join(theirs, '.git/worktrees/tf-bump-node'),
      {
        recursive: true,
      },
    );
    new OldBoardFolder(join(theirs, '.git')).work('w2', { worktree }).close();
    const link = await readFile(join(worktree, '.git'), 'utf8');

    await board.answers.trust((await board.open(theirs)).repository);

    expect(await readFile(join(worktree, '.git'), 'utf8')).toBe(link);
    expect(await disk.git(worktree, 'status', '--porcelain')).toBe('?? notes.txt');
  });
});
