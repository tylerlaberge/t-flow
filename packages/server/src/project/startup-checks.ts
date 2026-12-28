import type { StartupCheck } from '@t-flow/contract';
import type { AgentRuntime } from '../agents/agent-runtime.js';
import type { GitHubAccess, GitHubCli } from '../github/github-cli.js';

/**
 * The checks made once, as the server starts: that agents can run, that GitHub can be read,
 * and the limit in force. A check that fails stops nothing: it tells the developer what will not
 * work, and how to put it right. What a repository needs is checked for each by itself.
 */
export class StartupChecks {
  private made: StartupCheck[] = [];

  constructor(
    private readonly runtime: AgentRuntime,
    private readonly github: GitHubCli,
    /** How many agents may run at once. */
    private readonly limit: number,
  ) {}

  /** Every check, with that of a repository in its place among them. `null`: there is none. */
  allWith(git: StartupCheck | null): StartupCheck[] {
    const [agent, github, ...rest] = this.made;
    return [agent, github, git, ...rest].filter((check) => check != null);
  }

  async make(): Promise<void> {
    const [agent, access] = await Promise.all([this.runtime.check(), this.github.access()]);
    this.made = [
      { id: 'agent', ...agent },
      { id: 'github', ...this.githubCheck(access) },
      {
        id: 'limit',
        ok: true,
        text: `up to ${this.limit} ${this.limit === 1 ? 'agent' : 'agents'} at once`,
      },
    ];
  }

  private githubCheck(access: GitHubAccess): Pick<StartupCheck, 'ok' | 'text'> {
    switch (access) {
      case 'signed-in':
        return { ok: true, text: 'gh signed in' };
      case 'signed-out':
        return { ok: false, text: 'gh is not signed in: run gh auth login' };
      case 'not-installed':
        return {
          ok: false,
          text: 'gh not found: work can be described, but not taken from an issue',
        };
      default: {
        const unknown: never = access;
        return unknown;
      }
    }
  }
}
