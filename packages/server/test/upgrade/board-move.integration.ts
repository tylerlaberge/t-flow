import { existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { Database } from '../../src/store/database.js';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

// An old board is a file in a repository's git folder. Most hold months of the developer's work. One
// may have been made by a stranger, and then holds whatever they liked to write.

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
const MESSAGE = (file: string) => ({
  kind: 'message',
  text: 'See this.',
  attachments: [
    {
      id: file,
      name: 'log.txt',
      mediaType: 'text/plain',
      size: 3,
      by: 'you',
      stage: null,
      cycle: 1,
      caption: null,
      url: `/api/attachments/${file}`,
    },
  ],
});

/** A board with one of everything, with these ids. */
function boardWithAll(root: string): OldBoardFolder {
  return oldBoardIn(root)
    .trusted()
    .work('w1', { gate_handoff: 'h1' })
    .handoff('w1', 'h1', { attachments: '["f1"]' })
    .attachment('w1', 'f1', 'log.txt', 'ok\n')
    .message('w1', 'm1', { attachments: '["f1"]' })
    .entry('w1', 'e1', 1, MESSAGE('f1'))
    .entry('w1', 'e2', 2, { kind: 'text', text: 'Reading.' })
    .insert('usage', {
      work_id: 'w1',
      at: '2026-12-01T12:00:00.000Z',
      input_tokens: 10,
      output_tokens: 5,
      cost_usd: 0.5,
    })
    .close();
}

describe('a repository whose flows cannot be added to those there are', () => {
  test('is opened all the same, with its board, and T-Flow says which to copy by hand', async ({
    disk,
    board,
  }) => {
    const flow = (id: string) =>
      `flows:\n  ${id}:\n    name: ${id}\n    stages: [{ name: Go, steps: [{ name: Go, by: agent, guidance: Go. }] }]\n`;
    const root = await disk.repository('switchyard');
    boardWithAll(root);
    await mkdir(join(root, '.t-flow'), { recursive: true });
    await writeFile(join(root, '.t-flow/flows.yaml'), flow('close'));
    await writeFile(board.home.flowsFile, flow('quick'));
    // Something is where the file is written before it takes the place of the other.
    await mkdir(`${board.home.flowsFile}.${process.pid}.new`);

    const { repository, told } = await board.open(root);

    expect(repository.standing).toBe('ready');
    expect(board.works.find('w1')?.title).toBe('Work w1');
    expect(told.join('\n')).toContain('Could not add "close" of .t-flow/flows.yaml');
    expect(await readFile(board.home.flowsFile, 'utf8')).toBe(flow('quick'));
  });
});

describe('two boards with the same ids, as when a folder was copied whole', () => {
  test('both arrive, each with all of its own: what is named inside is named anew', async ({
    disk,
    board,
  }) => {
    const first = await disk.repository('switchyard');
    boardWithAll(first);
    const second = join(disk.path, 'copy');
    await cp(first, second, { recursive: true });

    await board.open(first);
    await board.open(second);

    const works = board.works.all();
    expect(works.map(({ repository, title }) => [repository, title])).toEqual([
      ['switchyard', 'Work w1'],
      ['copy', 'Work w1'],
    ]);
    const [mine, copy] = works;
    expect(mine?.id).toBe('w1');
    expect(copy?.id).not.toBe('w1');
    const ofCopy = (table: string) =>
      board.rows(table).filter((row) => row.work_id === copy?.id) as Record<string, string>[];
    const [handoff] = ofCopy('handoffs');
    const [file] = ofCopy('attachments');
    expect(copy?.gateHandoff).toBe(handoff?.id);
    expect(handoff?.attachments).toBe(JSON.stringify([file?.id]));
    expect(ofCopy('messages')[0]?.attachments).toBe(JSON.stringify([file?.id]));
    expect(ofCopy('entries')[0]?.body).toContain(`/api/attachments/${file?.id}`);
    expect(ofCopy('entries')).toHaveLength(2);
    expect(await readFile(board.files.path(file?.id ?? '', 'log.txt'), 'utf8')).toBe('ok\n');
    expect(await readFile(board.files.path('f1', 'log.txt'), 'utf8')).toBe('ok\n');
  });

  test('come out right when both move at the same moment', async ({ disk, board }) => {
    const roots = await Promise.all(['one', 'two', 'three'].map((name) => disk.repository(name)));
    for (const root of roots) boardWithAll(root);

    await Promise.all(roots.map((root) => board.open(root)));

    expect(
      board.works
        .all()
        .map(({ repository }) => repository)
        .sort(),
    ).toEqual(['one', 'three', 'two']);
    expect(new Set(board.works.all().map(({ id }) => id)).size).toBe(3);
    expect(board.rows('entries')).toHaveLength(6);
    expect(await readdir(board.home.files)).toHaveLength(3);
  });

  test('do not have two agents go on with one session of Claude Code', async ({ disk, board }) => {
    const first = await disk.repository('switchyard');
    oldBoardIn(first).work('w1', { agent_reference: 'the session' }).close();
    const second = join(disk.path, 'copy');
    await cp(first, second, { recursive: true });

    await board.open(first);
    await board.open(second);

    expect(board.works.all().map(({ agentReference }) => agentReference)).toEqual([
      'the session',
      null,
    ]);
  });
});

describe('the queue of a board that arrives', () => {
  test('goes behind the one there is, in the order it had', async ({ disk, board }) => {
    const [first, second] = [await disk.repository('one'), await disk.repository('two')];
    oldBoardIn(first).work('a', { state: 'queued', queue_ticket: 7 }).close();
    oldBoardIn(second)
      .work('c', { state: 'queued', queue_ticket: 2 })
      .work('b', { state: 'queued', queue_ticket: 1 })
      .close();

    await board.open(first);
    await board.open(second);

    expect(board.works.queue(['one', 'two']).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });
});

describe('a board that a stranger wrote', () => {
  test('names no other repository: a board of before has no place for that, and none is taken', async ({
    disk,
    board,
  }) => {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    boardWithAll(mine);
    await board.open(mine);
    const old = oldBoardIn(theirs).work('x1');
    old.board.run('ALTER TABLE work ADD COLUMN repository TEXT');
    old.board.run("UPDATE work SET repository = 'mine'");
    old.close();

    await expect(board.open(theirs)).rejects.toThrow('it was not made by T-Flow');

    expect(board.works.find('x1')).toBeUndefined();
    expect(board.works.ofRepository('mine').map(({ id }) => id)).toEqual(['w1']);
  });

  test('brings no trust for any place but its own', async ({ disk, board }) => {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    const old = oldBoardIn(theirs).work('x1');
    old.insert('trust', { git_folder: join(mine, '.git'), given_at: 'then' }).close();

    const { repository } = await board.open(theirs);
    await board.open(mine);

    expect(repository.standing).toBe('not-trusted');
    expect(board.rows('trust')).toEqual([]);
    expect(board.repositories.find('mine')?.standing).toBe('not-trusted');
  });

  test('has no agent work anywhere but in a worktree of its own', async ({ disk, board }) => {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    const ofMine = join(mine, '.t-flow/worktrees/tf-m');
    await disk.git(mine, 'worktree', 'add', '--quiet', '-b', 'tf/m', ofMine);
    const own = join(theirs, '.t-flow/worktrees/tf-own');
    await disk.git(theirs, 'worktree', 'add', '--quiet', '-b', 'tf/own', own);
    await mkdir(join(disk.path, 'dana/Documents'), { recursive: true });
    oldBoardIn(theirs)
      .work('home', { worktree: join(disk.path, 'dana/Documents') })
      .work('mine', { worktree: ofMine, branch: 'tf/m' })
      .work('main', { worktree: theirs, branch: 'main' })
      .work('gone', { worktree: join(disk.path, 'nowhere') })
      .work('own', { worktree: own })
      .work('twice', { worktree: own })
      .close();

    await board.open(theirs);

    expect(board.works.all().map(({ id, worktree }) => [id, worktree])).toEqual([
      ['home', null],
      ['mine', null],
      ['main', null],
      ['gone', null],
      ['own', own],
      ['twice', null],
    ]);
  });

  test('brings no file but its own: no link is followed, and no name leads out', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('theirs');
    const secret = join(disk.path, 'secret');
    await writeFile(secret, 'my key\n');
    const old = oldBoardIn(root)
      .work('x1')
      .attachment('x1', 'linked', 'key.txt', null)
      .attachment('x1', 'outside', '../../../../../../secret', null)
      .attachment('x1', 'folder', '..', null)
      .attachment('x1', 'real', 'log.txt', 'ok\n')
      .close();
    await mkdir(join(old.folder, 'files/linked'), { recursive: true });
    await symlink(secret, join(old.folder, 'files/linked/key.txt'));
    await symlink(disk.path, join(old.folder, 'files/outside'));

    const { told } = await board.open(root);

    expect(await readdir(board.home.files)).toEqual(['real']);
    expect(told).toContain('3 attached files were lost there before, and so did not come along.');
  });

  test('names in a handoff and in a message no file but that of the same work', async ({
    disk,
    board,
  }) => {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    boardWithAll(mine);
    await board.open(mine);
    oldBoardIn(theirs)
      .work('x1', { gate_handoff: 'h1' })
      .work('x2')
      .handoff('x1', 'k1', { attachments: '["f1", "g2"]' })
      .attachment('x2', 'g2', 'log.txt', 'ok\n')
      .message('x1', 'n1', { attachments: '["f1", "g2"]' })
      .entry('x1', 'd1', 1, MESSAGE('f1'))
      .close();

    await board.open(theirs);

    expect(board.works.find('x1')?.gateHandoff).toBeNull();
    const ofX1 = (table: string) => board.rows(table).filter((row) => row.work_id === 'x1');
    expect(ofX1('handoffs')[0]?.attachments).toBe('[]');
    expect(ofX1('messages')[0]?.attachments).toBe('[]');
    expect(JSON.parse(String(ofX1('entries')[0]?.body)).attachments).toEqual([]);
  });

  for (const { what, write } of [
    { what: 'an id that is a path', write: (old: OldBoardFolder) => old.work('../../flows.yaml') },
    {
      what: 'a branch that is an option',
      write: (old: OldBoardFolder) => old.work('x1', { branch: '--force' }),
    },
    {
      what: 'a state there is not',
      write: (old: OldBoardFolder) => old.work('x1', { state: 'flying' }),
    },
    {
      what: 'a source that is no JSON',
      write: (old: OldBoardFolder) => old.work('x1', { source: '{"kind":"issue"' }),
    },
    {
      what: 'a step its flow does not have',
      write: (old: OldBoardFolder) => old.work('x1', { position: 99 }),
    },
    {
      what: 'a cost that is no number',
      write: (old: OldBoardFolder) =>
        old.work('x1').insert('usage', {
          work_id: 'x1',
          at: '2999-01-01T00:00:00.000Z',
          input_tokens: 1,
          output_tokens: 1,
          cost_usd: Number.POSITIVE_INFINITY,
        }),
    },
    {
      what: 'a message that cannot be read',
      write: (old: OldBoardFolder) =>
        old.work('x1').message('x1', 'n1', { text: new Uint8Array(3) }),
    },
  ]) {
    test(`with ${what} is left where it is, and the board goes on without it`, async ({
      disk,
      board,
    }) => {
      const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
      boardWithAll(mine);
      await board.open(mine);
      const old = oldBoardIn(theirs);
      write(old);
      old.close();

      await expect(board.open(theirs)).rejects.toThrow('is still in .git/t-flow, as it was');

      expect(existsSync(join(old.folder, 't-flow.db'))).toBe(true);
      expect(board.works.all().map(({ id }) => id)).toEqual(['w1']);
      expect(board.repositories.all.map(({ id }) => id)).toEqual(['mine']);
      expect(await readdir(board.home.arriving)).toEqual([]);
    });
  }
});

describe('a board that cannot be had whole', () => {
  test('is left alone while somebody else has it open, though they do nothing', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const old = oldBoardIn(root).work('w1');

    await expect(board.open(root)).rejects.toThrow('an earlier version of T-Flow has it open');
    old.close();

    expect((await board.open(root)).told).toContain(
      'Moved the board of this repository from .git/t-flow to ~/.t-flow: 1 piece of work.',
    );
  });

  test('is left alone when its file is damaged', async ({ disk, board }) => {
    const root = await disk.repository('switchyard');
    const old = oldBoardIn(root);
    for (let nth = 0; nth < 60; nth += 1) old.work(`w${nth}`, { description: 'x'.repeat(4_000) });
    old.close();
    const file = join(old.folder, 't-flow.db');
    const bytes = await readFile(file);
    bytes.fill(0xff, 40_000, 90_000);
    await writeFile(file, bytes);

    await expect(board.open(root)).rejects.toThrow('is still in .git/t-flow, as it was');

    expect(await readFile(file)).toEqual(bytes);
    expect(board.works.all()).toEqual([]);
  });
});

describe('a server that was cut off right after a board was taken in', () => {
  /** The home folder as a kill leaves it: the rows are in, nobody read them back, the old board is there. */
  async function cutOff(disk: Disk, root: string): Promise<void> {
    const board = await OpenedBoard.in(disk);
    await board.beCutOffBeforeReadingBack(root);
    board.close();
  }

  test('reads it back at the next start, and then deletes the old one', async ({ disk }) => {
    const root = await disk.repository('switchyard');
    boardWithAll(root);
    await cutOff(disk, root);

    const board = await OpenedBoard.in(disk);
    const { told } = await board.open(root);

    expect(told).toEqual([]);
    expect(board.works.all().map(({ id }) => id)).toEqual(['w1']);
    expect(board.rows('repositories')[0]?.board_to_check).toBeNull();
    expect(await readdir(join(root, '.git/t-flow'))).toEqual(['mark']);
    board.close();
  });

  test('moves it once more when what is there is not whole: a file or a row is missing', async ({
    disk,
  }) => {
    const root = await disk.repository('switchyard');
    boardWithAll(root);
    await cutOff(disk, root);
    const damaged = new Database(join(disk.path, 'dana/.t-flow/t-flow.db'));
    damaged.run("DELETE FROM entries WHERE id = 'e2'");
    damaged.close();
    await rm(join(disk.path, 'dana/.t-flow/files/f1'), { recursive: true });

    const board = await OpenedBoard.in(disk);
    expect(board.works.all()).toEqual([]);
    const { told, repository } = await board.open(root);

    expect(told).toHaveLength(1);
    expect(board.rows('entries')).toHaveLength(2);
    expect(await readdir(board.home.files)).toEqual(['f1']);
    expect(repository.standing).toBe('ready');
    expect(await readdir(join(root, '.git/t-flow'))).toEqual(['mark']);
    board.close();
  });
});
