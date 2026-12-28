import { describe, expect, test } from 'vitest';
import { type CommandResult, Commands } from '../../src/system/commands.js';
import { Repository } from '../../src/workspace/repository.js';

/** A git that answers each command by its last argument, and fails at any other. */
class ScriptedGit extends Commands {
  constructor(private readonly answers: Record<string, string>) {
    super();
  }

  override async run(_program: string, args: readonly string[]): Promise<CommandResult> {
    const stdout = this.answers[args.at(-1) ?? ''];
    return {
      ran: true,
      exitCode: stdout === undefined ? 128 : 0,
      stdout: stdout ?? '',
      stderr: '',
    };
  }
}

const open = (gitFolder: string) =>
  Repository.open(
    new ScriptedGit({ '--show-toplevel': '/repo\n', '--git-common-dir': gitFolder }),
    '/repo/src',
  );

describe('the git folder of a repository', () => {
  test('is what git says it is, spaces and all', async () => {
    expect((await open('/my repo/.git\n')).gitFolder).toBe('/my repo/.git');
  });

  test('is not guessed under a git too old to say it: such a git prints the option back', async () => {
    await expect(open('--path-format=absolute\n.git\n')).rejects.toThrow(
      'T-Flow needs git 2.31 or later.',
    );
  });
});
