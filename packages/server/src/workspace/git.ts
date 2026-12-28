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

/**
 * Has git reach for nothing it does not have. Whatever a repository's config says of how to fetch is
 * then not done: it may name a program to run. The first is for any git, and the second for a newer
 * one, which then does not even try.
 */
const FETCHES_NOTHING = { GIT_ALLOW_PROTOCOL: 'none', GIT_NO_LAZY_FETCH: '1' };

/**
 * git, run in one folder. It fetches nothing, since T-Flow asks it things before the human has said
 * whether they trust the repository, and a file that a partial clone lacks is fetched as its config says.
 */
export class Git {
  constructor(
    private readonly commands: Commands,
    private readonly directory: string,
    private readonly fetches = false,
  ) {}

  /** The same git, which may fetch what the repository lacks. Only for one that is trusted. */
  get thatFetches(): Git {
    return new Git(this.commands, this.directory, true);
  }

  /** Runs git and gives what it printed, trimmed. Throws when git fails. */
  async read(...args: string[]): Promise<string> {
    const result = await this.attempt(...args);
    if (result.exitCode !== 0) throw new GitFailure(args, result.stderr);
    return result.stdout.trim();
  }

  /** Runs git where its failing is an answer too. */
  async attempt(...args: string[]): Promise<GitResult> {
    const result = await this.commands.run('git', args, {
      cwd: this.directory,
      ...(this.fetches ? {} : { environment: FETCHES_NOTHING }),
    });
    if (!result.ran) throw new CannotStart('T-Flow needs git, and git is not installed.');
    return result;
  }
}
