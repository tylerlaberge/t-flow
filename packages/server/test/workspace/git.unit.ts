import { expect, test } from 'vitest';
import { type CommandResult, Commands, type RunOptions } from '../../src/system/commands.js';
import { Git } from '../../src/workspace/git.js';

/** Runs nothing, and notes in which folder each program was to be started. */
class NotedCommands extends Commands {
  readonly started: { cwd: string; args: readonly string[] }[] = [];

  async run(_: string, args: readonly string[], { cwd }: RunOptions): Promise<CommandResult> {
    this.started.push({ cwd, args });
    return { ran: true, exitCode: 0, stdout: '', stderr: '' };
  }
}

// Node waits until a program has begun, and so until the folder it begins in has answered. On a network
// drive that lost its network that is for ever, for the whole server. git can go there by itself.
test('git is never started in the folder of a repository: it is told to go there', async () => {
  const commands = new NotedCommands();
  const git = new Git(commands, '/Volumes/away/switchyard');

  await git.attempt('rev-parse', 'HEAD');
  await git.change('worktree', 'add', '/elsewhere');

  expect(commands.started.map(({ cwd }) => cwd)).toEqual(['/', '/']);
  expect(commands.started[0]?.args).toEqual([
    '-C',
    '/Volumes/away/switchyard',
    'rev-parse',
    'HEAD',
  ]);
});
