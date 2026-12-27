import { CannotStart } from '../errors/cannot-start.js';
import type { Commands } from '../system/commands.js';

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
    const result = await this.attempt(...args);
    if (result.exitCode !== 0) throw new GitFailure(args, result.stderr);
    return result.stdout.trim();
  }

  /** Runs git where its failing is an answer too. */
  async attempt(...args: string[]): Promise<GitResult> {
    const result = await this.commands.run('git', args, { cwd: this.directory });
    if (!result.ran) throw new CannotStart('T-Flow needs git, and git is not installed.');
    return result;
  }
}
