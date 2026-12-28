import { cp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test as base, describe, expect } from 'vitest';
import { OldBoardFolder } from '../fakes/old-boards.js';
import { Disk, OpenedBoard } from '../fakes/opened-board.js';

// The files that came with work moved with its board. An agent that has yet to be told of them is told
// where they are now, and one that was told before hears that they are in another place.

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

const told = (root: string, id: string, name: string) =>
  `Do it.\n\nFiles attached to the work:\n- ${name}: ${join(root, '.git/t-flow/files', id, name)}\n\nYour step now.`;

/** The path that a text names for a file. */
const pathOf = (name: string, text: string | null | undefined) =>
  new RegExp(`^- ${name}: (.+)$`, 'm').exec(text ?? '')?.[1] ?? '';

describe('work whose agent has not begun', () => {
  test('has it told where its files are now, whether it queued or was held back', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    new OldBoardFolder(join(root, '.git'))
      .trusted()
      .work('w1', { state: 'queued', queue_ticket: 1, briefing: told(root, 'f1', 'run.log') })
      .work('w2', { briefing: told(root, 'f2', 'run.log') })
      .work('w3', { briefing: told(root, 'f1', 'run.log') })
      .attachment('w1', 'f1', 'run.log', 'one\n')
      .attachment('w2', 'f2', 'run.log', 'two\n')
      .close();

    await board.open(root);

    const briefingOf = (id: string) => board.works.find(id)?.briefing?.text;
    expect(await readFile(pathOf('run.log', briefingOf('w1')), 'utf8')).toBe('one\n');
    expect(await readFile(pathOf('run.log', briefingOf('w2')), 'utf8')).toBe('two\n');
    expect(briefingOf('w1')).toContain('Do it.\n\nFiles attached');
    expect(briefingOf('w1')).toContain('\n\nYour step now.');
    // It names a file of other work, which no version wrote: that is not given to it.
    expect(briefingOf('w3')).toBe(told(root, 'f1', 'run.log'));
    // They are told of it already, so there is nothing more to say.
    expect(board.works.find('w1')?.notice).toBeNull();
  });

  test('has it told by the names the files have now, when the board was on yours already', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    new OldBoardFolder(join(root, '.git'))
      .trusted()
      .work('w1', { state: 'queued', queue_ticket: 1, briefing: told(root, 'f1', 'run.log') })
      .attachment('w1', 'f1', 'run.log', 'one\n')
      .close();
    const copy = join(disk.path, 'copy');
    await cp(root, copy, { recursive: true });
    await board.open(root);

    await board.open(copy);

    const [arrived] = board.works.ofRepository('copy');
    const path = pathOf('run.log', arrived?.briefing?.text);
    expect(path).toContain('/copy/');
    expect(path).not.toContain('/f1/');
    expect(await readFile(path, 'utf8')).toBe('one\n');
  });
});

describe('work whose agent was told of its files before', () => {
  test('has it told that they are in another place, with the next thing it hears', async ({
    disk,
    board,
  }) => {
    const root = await disk.repository('switchyard');
    const had = join(root, '.git/t-flow/files/f1/run.log');
    new OldBoardFolder(join(root, '.git'))
      .trusted()
      .work('w1', { state: 'waiting', agent_reference: 'an agent' })
      .work('w2', { state: 'working', agent_reference: 'another', command: `Bash cat ${had}` })
      .work('w3', { state: 'done', position: null, agent_reference: 'a third' })
      .work('w4', { state: 'waiting', agent_reference: 'a fourth' })
      .attachment('w1', 'f0', 'sketch.png', 'png\n')
      .attachment('w2', 'f1', 'run.log', 'one\n')
      .attachment('w3', 'f3', 'run.log', 'three\n')
      .insert('attachments', {
        id: 'f4',
        work_id: 'w4',
        name: 'its-own.webm',
        media_type: 'video/webm',
        size: 1,
        added_by: 'agent',
        cycle: 1,
      })
      .close();

    await board.open(root);

    const [atGate, working, done, own] = board.works.all();
    expect(await readFile(pathOf('sketch.png', atGate?.notice), 'utf8')).toBe('png\n');
    expect(working?.command).toBe(`Bash cat ${pathOf('run.log', working?.notice)}`);
    expect([done?.notice, own?.notice]).toEqual([null, null]);
  });
});
