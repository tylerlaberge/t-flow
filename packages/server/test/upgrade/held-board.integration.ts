import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmod } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { Database } from '../../src/store/database.js';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

// An earlier T-Flow may be started in a repository at the very moment its board moves. What it wrote
// then would be on neither board. So for as long as the move takes nobody else may write to the old
// one, and once it is let go it is as good as it was.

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

/**
 * Another process that wants to write to the board, as an earlier T-Flow does: again and again, for as
 * long as something arrives in the home folder. It then says how often it tried, and how often it got
 * something written.
 */
const INTRUDER = `
  const { DatabaseSync } = require('node:sqlite');
  const { existsSync, readdirSync } = require('node:fs');
  const [file, arriving] = process.argv.slice(1);
  const isMoving = () => { try { return readdirSync(arriving).length > 0; } catch { return false; } };
  let tried = 0, wrote = 0, was = false;
  const add = "INSERT INTO usage (work_id, at, input_tokens, output_tokens, cost_usd) VALUES ('late', '2026-12-01T12:00:00.000Z', 1, 1, 1)";
  setInterval(() => {
    if (!isMoving()) { if (was) { console.log(JSON.stringify({ tried, wrote })); process.exit(0); } return; }
    was = true;
    if (!existsSync(file)) return;
    tried += 1;
    try {
      const board = new DatabaseSync(file, { timeout: 0 });
      board.exec('PRAGMA journal_mode = WAL; ' + add);
      wrote += 1;
    } catch {}
  }, 1);
  console.log('ready');
`;

async function intruderOn(old: OldBoardFolder, board: OpenedBoard) {
  const database = join(old.folder, 't-flow.db');
  const args = ['--no-warnings', '-e', INTRUDER, database, board.home.arriving];
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
  let said = '';
  child.stdout.on('data', (chunk) => {
    said += chunk;
  });
  await once(child.stdout, 'data');
  return async (): Promise<{ tried: number; wrote: number }> => {
    if (child.exitCode === null) await once(child, 'exit');
    return JSON.parse(said.split('\n')[1] ?? '{}');
  };
}

/** A board whose files take a moment to copy, so that there is time to get in between. */
function slowBoard(root: string): OldBoardFolder {
  const old = new OldBoardFolder(join(root, '.git')).trusted().work('w1');
  for (let nth = 0; nth < 20; nth += 1) {
    old.attachment('w1', `f${nth}`, 'clip.webm', String(nth % 10).repeat(4_000_000));
  }
  return old;
}

describe('the board of a repository, while it moves', () => {
  test('takes nothing from another process: what that wrote would be on neither board', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const old = slowBoard(root).close();
    const outcome = await intruderOn(old, board);

    await board.open(root);

    const { tried, wrote } = await outcome();
    expect(tried).toBeGreaterThan(3);
    expect(wrote).toBe(0);
    expect(board.works.all()).toHaveLength(1);
  });

  test('is let go whole when the move is refused, and then takes what is written to it', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const old = slowBoard(root).attachment('w1', 'zz', 'closed.txt', 'ok').close();
    await chmod(join(old.folder, 'files/zz/closed.txt'), 0o000);
    const outcome = await intruderOn(old, board);

    await expect(board.open(root)).rejects.toThrow('is still in .git/t-flow, as it was');

    const { tried, wrote } = await outcome();
    expect(tried).toBeGreaterThan(3);
    const after = new Database(join(old.folder, 't-flow.db'));
    // What was written came after the board was let go, and is all there.
    const late = after.first("SELECT COUNT(*) AS count FROM usage WHERE work_id = 'late'");
    expect(late).toEqual({ count: wrote });
    after.run("UPDATE work SET note = 'Written since.'");
    expect(after.problems()).toEqual([]);
    after.close();
    const again = new Database(join(old.folder, 't-flow.db'), { readOnly: true });
    expect(again.first('SELECT note FROM work')).toMatchObject({ note: 'Written since.' });
    again.close();
  });
});
