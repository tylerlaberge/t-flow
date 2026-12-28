import { CannotStart } from '../errors/cannot-start.js';
import { A_LONG_WHILE_MS, A_LOOK_MS, type Commands, TOOK_TOO_LONG } from '../system/commands.js';

/** A folder to start a program in. */
const ALWAYS_THERE = '/';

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
 * git did not end in time, which is no answer: the disk may only be slow, and nothing is known of what was
 * asked.
 */
export class GitTookTooLong extends GitFailure {}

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
    // git goes to the folder itself. Node would start it there, and wait until the folder has answered:
    // on a network drive that lost its network, that is for ever, and for the whole server.
    const fetching = this.fetches ? {} : FETCHES_NOTHING;
    const options = { cwd: ALWAYS_THERE, within, environment: { ...fetching, ...environment } };
    const result = await this.commands.run('git', ['-C', this.directory, ...args], options);
    if (!result.ran) throw new CannotStart('T-Flow needs git, and git is not installed.');
    // To say nothing is no answer, and must not be taken for one: that something is not there, say.
    if (result.exitCode === TOOK_TOO_LONG) throw new GitTookTooLong(args, result.stderr);
    return result;
  }
}
