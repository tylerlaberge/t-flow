import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { ChildProcessCommands } from '../../src/system/child-process-commands.js';

const commands = new ChildProcessCommands();
const here = { cwd: tmpdir(), within: 5_000 };

describe('a program T-Flow runs', () => {
  test('is ended when it takes too long, and has failed: nobody waits on for it', async () => {
    const started = performance.now();

    const result = await commands.run('sleep', ['30'], { ...here, within: 200 });

    expect(result).toMatchObject({ ran: true, exitCode: 124 });
    expect(performance.now() - started).toBeLessThan(3_000);
  });

  test('that is not installed is told from one whose folder is gone', async () => {
    const folder = await mkdtemp(join(tmpdir(), 't-flow-gone-'));
    await rm(folder, { recursive: true });

    expect(await commands.run('no-such-program', [], here)).toEqual({ ran: false });
    expect(await commands.run('git', ['status'], { ...here, cwd: folder })).toMatchObject({
      ran: true,
      exitCode: expect.not.stringMatching('0'),
    });
  });
});
