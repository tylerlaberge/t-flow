import { describe, expect, test } from 'vitest';
import { type CommandResult, Commands, type RunOptions } from '../../src/system/commands.js';
import { Git } from '../../src/workspace/git.js';

/** Notes what each git is run with. */
class NotingCommands extends Commands {
  readonly environments: RunOptions['environment'][] = [];

  async run(_: string, __: readonly string[], options: RunOptions): Promise<CommandResult> {
    this.environments.push(options.environment);
    return { ran: true, exitCode: 0, stdout: '', stderr: '' };
  }
}

describe('git, asked by T-Flow', () => {
  test('may fetch nothing, unless it is asked to be one that fetches', async () => {
    const commands = new NotingCommands();
    const git = new Git(commands, '/repo');

    await git.attempt('rev-parse', 'HEAD');
    await git.read('ls-files');
    await git.thatFetches.read('worktree', 'add', '/worktree');

    expect(commands.environments).toEqual([
      { GIT_ALLOW_PROTOCOL: 'none', GIT_NO_LAZY_FETCH: '1' },
      { GIT_ALLOW_PROTOCOL: 'none', GIT_NO_LAZY_FETCH: '1' },
      undefined,
    ]);
  });
});
