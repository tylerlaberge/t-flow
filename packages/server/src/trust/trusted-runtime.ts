import type { Models, PlanUsage } from '@t-flow/contract';
import {
  type AgentAssignment,
  type AgentListener,
  AgentRuntime,
  type AgentSession,
  type RuntimeCheck,
} from '../agents/agent-runtime.js';
import type { Trust } from './trust.js';

/**
 * A runtime that starts no agent in a repository the human does not trust. Nothing should ask it
 * to, since nothing on the board moves before the trust: this is the one door every agent comes
 * through, and it is shut whatever else goes wrong.
 */
export class TrustedRuntime extends AgentRuntime {
  constructor(
    private readonly runtime: AgentRuntime,
    private readonly trust: Pick<Trust, 'check'>,
  ) {
    super();
  }

  check(): Promise<RuntimeCheck> {
    return this.runtime.check();
  }

  models(): Promise<Models> {
    return this.runtime.models();
  }

  followPlan(told: (usage: PlanUsage | null) => void): () => void {
    return this.runtime.followPlan(told);
  }

  async start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession> {
    this.trust.check();
    return this.runtime.start(assignment, listener);
  }

  async resume(
    assignment: AgentAssignment,
    reference: string,
    listener: AgentListener,
  ): Promise<AgentSession> {
    this.trust.check();
    return this.runtime.resume(assignment, reference, listener);
  }
}
