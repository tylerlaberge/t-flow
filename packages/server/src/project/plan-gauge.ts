import type { PlanUsage } from '@t-flow/contract';
import type { AgentRuntime } from '../agents/agent-runtime.js';

/**
 * How much of the plan's limits is used, as the runtime last told it. It is not stored: a server
 * that starts knows nothing until its runtime has said.
 */
export class PlanGauge {
  private lastTold: PlanUsage | null = null;
  private stopFollowing: (() => void) | null = null;

  get usage(): PlanUsage | null {
    return this.lastTold;
  }

  /** Follows what the runtime tells, and says each time that it told something. */
  follow(runtime: AgentRuntime, told: () => void): void {
    this.stopFollowing = runtime.followPlan((usage) => {
      this.lastTold = usage;
      told();
    });
  }

  stop(): void {
    this.stopFollowing?.();
    this.stopFollowing = null;
  }
}
