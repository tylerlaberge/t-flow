import { CannotStart } from '../errors/cannot-start.js';
import { A_LONG_WHILE_MS, A_LOOK_MS, type Commands, TOOK_TOO_LONG } from '../system/commands.js';

/** What a git command came to. */
export interface GitResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/** git failed where T-Flow needed it to work. */
export class GitFailure extends Error {
  constructor(args: readonly string[], stderr: string) {
    super(`git ${args.join(' ')} failed: ${stderr.trim()}`);
    this.name = 'GitFailure';
  }
}

/** git, run in one folder. */
export class Git {
  constructor(
    private readonly commands: Commands,
    private readonly directory: string,
  ) {}

  /** Runs git and gives what it printed, trimmed. Throws when git fails. */
  async read(...args: string[]): Promise<string> {
    return this.printed(args, await this.attempt(...args));
  }

  /** Runs git where its failing is an answer too. That it did not end in time is none: that throws. */
  attempt(...args: string[]): Promise<GitResult> {
    // What went wrong is told apart by git's words, so these have to be the ones that T-Flow knows.
    return this.run(args, A_LOOK_MS, { LC_ALL: 'C' });
  }

  /** Runs git where it writes or deletes a whole worktree, which may take long. Throws when it fails. */
  async change(...args: string[]): Promise<string> {
    return this.printed(args, await this.attemptChange(...args));
  }

  /** The same, where its failing is an answer too. */
  attemptChange(...args: string[]): Promise<GitResult> {
    return this.run(args, A_LONG_WHILE_MS);
  }

  private printed(args: readonly string[], result: GitResult): string {
    if (result.exitCode !== 0) throw new GitFailure(args, result.stderr);
    return result.stdout.trim();
  }

  private async run(
    args: string[],
    within: number,
    environment: Record<string, string> = {},
  ): Promise<GitResult> {
    const options = { cwd: this.directory, within, environment };
    const result = await this.commands.run('git', args, options);
    if (!result.ran) throw new CannotStart('T-Flow needs git, and git is not installed.');
    // To say nothing is no answer, and must not be taken for one: that something is not there, say.
    if (result.exitCode === TOOK_TOO_LONG) throw new GitFailure(args, result.stderr);
    return result;
  }
}
