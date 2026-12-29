import type { StartupCheck } from '@t-flow/contract';
import type { AgentRuntime } from '../agents/agent-runtime.js';

/**
 * The checks made once, as the server starts: that agents can run, and the limit in force. A check that
 * fails stops nothing: it tells the developer what will not work, and how to put it right. What a
 * repository needs is checked for each by itself.
 */
export class StartupChecks {
  private made: StartupCheck[] = [];

  constructor(
    private readonly runtime: AgentRuntime,
    /** How many agents may run at once. */
    private readonly limit: number,
  ) {}

  /** Every check, with that of a repository in its place among them. `null`: there is none. */
  allWith(git: StartupCheck | null): StartupCheck[] {
    const [agent, ...rest] = this.made;
    return [agent, git, ...rest].filter((check) => check != null);
  }

  async make(): Promise<void> {
    this.made = [
      { id: 'agent', ...(await this.runtime.check()) },
      {
        id: 'limit',
        ok: true,
        text: `up to ${this.limit} ${this.limit === 1 ? 'agent' : 'agents'} at once`,
      },
    ];
  }
}
