import type { StartupCheck } from '@t-flow/contract';
import type { AgentRuntime } from '../agents/agent-runtime.js';
import type { GitHubAccess, GitHubCli } from '../github/github-cli.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';

/**
 * The checks made once, as the server starts: that agents can run, that GitHub can be read,
 * that worktrees can be made, and the limit in force. A check that fails stops nothing: it
 * tells the developer what will not work, and how to put it right.
 */
export class StartupChecks {
  private made: StartupCheck[] = [];

  constructor(
    private readonly runtime: AgentRuntime,
    private readonly github: GitHubCli,
    private readonly worktrees: WorktreeKeeper,
    /** How many agents may run at once. */
    private readonly limit: number,
  ) {}

  get all(): StartupCheck[] {
    return this.made;
  }

  async make(): Promise<void> {
    const [agent, access, worktreesReady] = await Promise.all([
      this.runtime.check(),
      this.github.access(),
      this.worktrees.ready(),
    ]);
    this.made = [
      { id: 'agent', ...agent },
      { id: 'github', ...this.githubCheck(access) },
      worktreesReady
        ? { id: 'git', ok: true, text: 'git worktrees ready' }
        : { id: 'git', ok: false, text: 'git worktrees need a first commit in this repository' },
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
