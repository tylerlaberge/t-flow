import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { test as base, describe, expect } from 'vitest';
import { HeavyPrograms } from '../../src/heavy/heavy-programs.js';

const run = promisify(execFile);

/** A machine with one program, `greet`, and an agent's shell in which `greet loudly` is heavy. */
class AgentsShell {
  private constructor(
    private readonly root: string,
    private readonly programs: HeavyPrograms,
  ) {}

  static async make(): Promise<AgentsShell> {
    const root = await mkdtemp(join(tmpdir(), "t-flow it's "));
    await mkdir(join(root, 'bin'));
    await writeFile(join(root, 'bin', 'greet'), '#!/bin/sh\nprintf "<%s>" "$@"\n');
    await chmod(join(root, 'bin', 'greet'), 0o755);
    const programs = new HeavyPrograms(
      { limit: 1, commands: ['greet loudly', 'missing'] },
      { folder: join(root, 'heavy'), serverFile: join(root, 'server.json') },
    );
    await programs.write();
    return new AgentsShell(root, programs);
  }

  /** What a command prints, with these variables set for the server that started the agent. */
  async prints(command: string, variables: Record<string, string> = {}): Promise<string> {
    const shell = this.programs.shellOf('work-1');
    const lines = `. "$STARTUP"\n${command}`;
    const { stdout, stderr } = await run('/bin/sh', ['-c', lines], {
      env: {
        ...shell?.environment,
        ...variables,
        STARTUP: shell?.startup,
        PATH: `${join(this.root, 'bin')}:/usr/bin:/bin`,
      },
    });
    return stdout + stderr;
  }

  remove(): Promise<void> {
    return rm(this.root, { recursive: true, force: true });
  }
}

const test = base.extend<{ shell: AgentsShell }>({
  shell: async ({}, use) => {
    const shell = await AgentsShell.make();
    await use(shell);
    await shell.remove();
  },
});

describe('a program that stands in for a real one', () => {
  test('lets through what is not heavy, with its arguments untouched', async ({ shell }) => {
    expect(await shell.prints(`greet 'a  b' '*' "it's" '' '$HOME'`)).toBe(
      "<a  b><*><it's><><$HOME>",
    );
  });

  test('takes only whole words for a match', async ({ shell }) => {
    expect(await shell.prints('greet loudlyish')).toBe('<loudlyish>');
  });

  test('says that a program is not there as the shell does', async ({ shell }) => {
    expect(await shell.prints('missing || echo "exit $?"')).toBe(
      'exit 127\nmissing: command not found\n',
    );
  });

  test('lets a command through that runs inside a turn', async ({ shell }) => {
    expect(await shell.prints('T_FLOW_HAS_TURN=1 greet loudly you')).toBe('<loudly><you>');
  });

  test('begins outside any turn, though the server was started inside one', async ({ shell }) => {
    const inside = { T_FLOW_HAS_TURN: '1' };

    expect(await shell.prints('echo "<$T_FLOW_HAS_TURN>"', inside)).toBe('<>\n');
  });
});
