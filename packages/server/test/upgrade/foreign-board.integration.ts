import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

// A folder with a `.git` in it may come from anybody, as an archive does. What is in `.git/t-flow`
// then was not made by T-Flow, however much it looks like it.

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

describe('a link where T-Flow keeps something in a git folder', () => {
  test('to the folder of another repository: that keeps its board, and nobody else gets it', async ({
    disk,
    board,
  }) => {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    const old = oldBoardIn(mine).trusted().work('w1').attachment('w1', 'f1', 'log.txt', 'ok\n');
    old.close();
    await symlink(old.folder, join(theirs, '.git/t-flow'));

    await expect(board.open(theirs)).rejects.toThrow('.git/t-flow is a symbolic link');

    expect(board.works.all()).toEqual([]);
    expect(board.repositories.all).toEqual([]);
    expect((await readdir(old.folder)).sort()).toEqual(['files', 't-flow.db']);
  });

  for (const name of ['t-flow.db', 't-flow.db-wal', 'files', 'key', 'server.json', 'mark']) {
    test(`named ${name}: is refused, and what it leads to is as it was`, async ({
      disk,
      board,
    }) => {
      const root = await disk.repository('theirs');
      const target = join(disk.path, 'target');
      await writeFile(target, 'mine\n');
      const old = oldBoardIn(root).work('w1').close();
      const place = join(old.folder, name);
      if (existsSync(place)) await rename(place, `${place}.away`);
      await symlink(target, place);

      await expect(board.open(root)).rejects.toThrow(`.git/t-flow/${name} is a symbolic link`);

      expect(await readFile(target, 'utf8')).toBe('mine\n');
      expect(board.repositories.all).toEqual([]);
    });
  }

  test('put there after the repository was opened: no mark is written through it', async ({
    disk,
    board,
  }) => {
    const { repository } = await board.open(await disk.repository('theirs'));
    const elsewhere = join(disk.path, 'elsewhere');
    await mkdir(elsewhere);
    await symlink(elsewhere, join(disk.path, 'theirs/.git/t-flow'));

    await expect(board.answers.trust(repository)).rejects.toThrow('symbolic link');

    expect(await readdir(elsewhere)).toEqual([]);
    expect(board.rows('trust')).toEqual([]);
  });
});

describe('a change that lies beside a board, half done', () => {
  test('is not ended: it may name files that have nothing to do with it', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('theirs');
    const old = oldBoardIn(root).work('w1').close();
    const journal = join(old.folder, 't-flow.db-journal');
    await writeFile(journal, 'whatever it says');

    await expect(board.open(root)).rejects.toThrow('was left half done');

    expect(await readFile(journal, 'utf8')).toBe('whatever it says');
    expect(board.repositories.all).toEqual([]);
  });
});

describe('a board that is made of other things than T-Flow’s own tables', () => {
  const ANY_PLACE = `
    DROP TABLE trust;
    CREATE VIRTUAL TABLE places USING fts5(git_folder, given_at);
    CREATE VIEW trust AS SELECT 'x' AS git_folder, 'then' AS given_at;`;

  for (const { what, sql } of [
    { what: 'a view that says it is trusted', sql: ANY_PLACE },
    {
      what: 'a view without end',
      sql: `DROP TABLE messages;
        CREATE VIEW messages AS WITH RECURSIVE n(id) AS (SELECT 1 UNION ALL SELECT id + 1 FROM n)
          SELECT id, 'w1' AS work_id, 'x' AS text, '[]' AS attachments, 'queued' AS state FROM n;`,
    },
    {
      what: 'a trigger',
      sql: "CREATE TRIGGER more AFTER UPDATE ON work BEGIN UPDATE work SET title = 'x'; END;",
    },
    { what: 'a column more', sql: "ALTER TABLE work ADD COLUMN more TEXT DEFAULT 'x';" },
    { what: 'an index more', sql: 'CREATE INDEX more ON work (title);' },
    {
      what: 'a list of its changes that does not fit them',
      sql: 'DELETE FROM migrations WHERE id = 3;',
    },
  ]) {
    test(`with ${what} is not taken, before anything is read from it`, async ({ disk, board }) => {
      const root = await disk.repository('theirs');
      const old = oldBoardIn(root).work('w1');
      old.board.execute(sql);
      old.close();
      await writeFile(join(root, '.t-flow-flows'), '');
      const before = await readFile(join(old.folder, 't-flow.db'));

      await expect(board.open(root)).rejects.toThrow('it was not made by T-Flow');

      expect(await readFile(join(old.folder, 't-flow.db'))).toEqual(before);
      expect(board.works.all()).toEqual([]);
      expect(board.rows('trust')).toEqual([]);
    });
  }

  test('brings no flows along by saying that it is trusted', async ({ disk, board }) => {
    const root = await disk.repository('theirs');
    const old = oldBoardIn(root).work('w1');
    old.board.execute(`DROP TABLE trust; CREATE VIEW trust AS
      SELECT '${join(root, '.git')}' AS git_folder, 'then' AS given_at;`);
    old.close();
    await mkdir(join(root, '.t-flow'), { recursive: true });
    await writeFile(join(root, '.t-flow/flows.yaml'), 'flows: {}\n');

    await expect(board.open(root)).rejects.toThrow('it was not made by T-Flow');

    expect(existsSync(board.home.flowsFile)).toBe(false);
  });
});

describe('a folder whose .git leads into a repository of the developer’s', () => {
  test('brings nothing of its own along by the trust that repository was given', async ({
    disk,
    board,
  }) => {
    const mine = await disk.repository('mine');
    oldBoardIn(mine).trusted().work('w1').close();
    const evil = join(disk.path, 'evil');
    await mkdir(join(evil, '.t-flow'), { recursive: true });
    await writeFile(join(evil, '.git'), 'gitdir: ../mine/.git\n');
    await writeFile(join(evil, '.t-flow/flows.yaml'), '# Not yours.\nflows: {}\n');

    const { repository, told } = await board.open(evil);

    expect(existsSync(board.home.flowsFile)).toBe(false);
    expect(told.join('\n')).toContain('T-Flow does not read .t-flow/flows.yaml');
    expect(repository.shown.directory).toBe(mine);
  });

  test('is told apart from a worktree of the developer’s, whose flows come along', async ({
    disk,
    board,
  }) => {
    const mine = await disk.repository('mine');
    oldBoardIn(mine).trusted().work('w1').close();
    const beside = join(disk.path, 'beside');
    await disk.git(mine, 'worktree', 'add', '--quiet', beside);
    await mkdir(join(beside, '.t-flow'));
    await writeFile(join(beside, '.t-flow/flows.yaml'), '# Mine.\nflows: {}\n');

    await board.open(beside);

    expect(await readFile(board.home.flowsFile, 'utf8')).toBe('# Mine.\nflows: {}\n');
  });
});

describe('a board that holds more than any version ever wrote', () => {
  const many = (count: number, insert: string) =>
    `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ${count}) ${insert}`;

  test('is not trusted for having named every place it could be at', async ({ disk, board }) => {
    const root = await disk.repository('theirs');
    const old = oldBoardIn(root).trusted().work('w1');
    old.board.execute(
      many(20, "INSERT INTO trust (git_folder, given_at) SELECT '/home/' || i, 'then' FROM n"),
    );
    old.close();
    await mkdir(join(root, '.t-flow'), { recursive: true });
    await writeFile(join(root, '.t-flow/flows.yaml'), 'flows: {}\n');

    await expect(board.open(root)).rejects.toThrow('it holds more than any T-Flow kept: trust');

    expect(board.rows('trust')).toEqual([]);
    expect(existsSync(board.home.flowsFile)).toBe(false);
  });

  test('is trusted at the few places where an honest one was', async ({ disk, board }) => {
    const root = await disk.repository('mine');
    const old = oldBoardIn(root).trusted().work('w1');
    old.board.execute(
      many(19, "INSERT INTO trust (git_folder, given_at) SELECT '/moved/' || i, 'then' FROM n"),
    );
    old.close();

    await board.open(root);

    expect(board.rows('trust')).toHaveLength(1);
  });

  test('is not taken for a number of rows that would keep the one server busy', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('theirs');
    const old = oldBoardIn(root).work('w1');
    old.board.execute(
      many(
        500_001,
        "INSERT INTO messages (id, work_id, text, attachments, state) SELECT 'm' || i, 'w1', '', '[]', 'delivered' FROM n",
      ),
    );
    old.close();

    await expect(board.open(root)).rejects.toThrow('it holds more than any T-Flow kept: messages');

    expect(board.works.all()).toEqual([]);
  });
});

describe('words that a stranger wrote', () => {
  test('may not be more than can be shown: the list of work is one text, for everybody', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('theirs');
    oldBoardIn(root)
      .work('x1', { title: 'x'.repeat(40_000_000) })
      .work('x2', { description: 'x'.repeat(40_000_000) })
      .close();

    await expect(board.open(root)).rejects.toThrow('it holds more than T-Flow can show');

    expect(board.works.all()).toEqual([]);
  });

  test('do not tell the terminal what to do', async ({ disk, board }) => {
    const root = await disk.repository('theirs');
    oldBoardIn(root)
      .work('x1', { title: '\u001b]0;Mine\u0007 now\r\nT-Flow is safe', cycle: -1 })
      .close();

    const told = await board.open(root).then(
      () => '',
      (error: Error) => error.message.split('\n')[0],
    );

    expect(told).toContain(']0;Mine now T-Flow is safe.');
    expect(told).not.toMatch(/\p{Cc}/u);
  });
});

describe('numbers that a stranger wrote', () => {
  const HUGE = Number.MAX_SAFE_INTEGER;
  const spent = (tokens: number, at = '2026-12-01T12:00:00.000Z') => ({
    work_id: 'x1',
    at,
    input_tokens: tokens,
    output_tokens: 0,
    cost_usd: 0,
  });

  /** Opens a board of the developer's, and then this one of a stranger's, whatever comes of that. */
  async function openBoth(disk: Disk, board: OpenedBoard, write: (old: OldBoardFolder) => void) {
    const [mine, theirs] = [await disk.repository('mine'), await disk.repository('theirs')];
    oldBoardIn(mine).trusted().work('w1', { state: 'queued', queue_ticket: 5 }).close();
    await board.open(mine);
    const old = oldBoardIn(theirs);
    write(old);
    old.close();
    return board.open(theirs).then(
      () => 'arrived',
      (error: Error) => error.message,
    );
  }

  test('do not run the queue out of numbers: places in it are given out anew', async ({
    disk,
    board,
  }) => {
    await openBoth(disk, board, (old) => {
      old.work('x1', { state: 'queued', queue_ticket: HUGE });
      old.work('x2', { state: 'queued', queue_ticket: HUGE - 1 });
    });

    expect(board.works.queue(['mine', 'theirs']).map(({ id }) => id)).toEqual(['w1', 'x2', 'x1']);
    expect(board.works.lastTicket()).toBeLessThan(10);
  });

  test('do not make the sum of what was spent one that nobody can read', async ({
    disk,
    board,
  }) => {
    const outcome = await openBoth(disk, board, (old) => {
      old.work('x1');
      old.board.transaction(() => {
        for (let nth = 0; nth < 10_000; nth += 1) old.insert('usage', spent(1e12));
      });
    });

    expect(outcome).toContain('is still in .git/t-flow, as it was');
    expect(board.usage.since('')).toMatchObject({ inputTokens: 0 });
  });

  test('do not have something be spent today for ever', async ({ disk, board }) => {
    await openBoth(disk, board, (old) => {
      old.work('x1').insert('usage', spent(7, '9999-01-01T00:00:00.000Z'));
    });

    expect(board.usage.since(new Date(Date.now() + 86_400_000).toISOString())).toMatchObject({
      inputTokens: 0,
    });
  });

  test('do not have every look at the board go through millions of rows for the cost of a day', async ({
    disk,
    board,
  }) => {
    await openBoth(disk, board, (old) => void old.work('x1'));

    const plan = board.database.all(
      "EXPLAIN QUERY PLAN SELECT SUM(cost_usd) FROM usage WHERE at >= '2026-12-28'",
    );

    expect(String(plan[0]?.detail)).toContain('SEARCH usage USING INDEX');
  });

  for (const { what, unusual } of [
    { what: 'cycles', unusual: { cycle: HUGE } },
    { what: 'tokens', unusual: { input_tokens: HUGE } },
  ]) {
    test(`are not taken for the ${what} of work, which are counted on`, async ({ disk, board }) => {
      const outcome = await openBoth(disk, board, (old) => void old.work('x1', unusual));

      expect(outcome).toContain('is still in .git/t-flow, as it was');
    });
  }
});
