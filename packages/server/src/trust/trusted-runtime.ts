import type { Models, PlanUsage } from '@t-flow/contract';
import {
  type AgentAssignment,
  type AgentListener,
  AgentRuntime,
  type AgentSession,
  type RuntimeCheck,
  type WritingRequest,
} from '../agents/agent-runtime.js';

/** Who says whether Claude may be started. Each throws when it may not. */
export interface Permit {
  /** To write a text, in no repository. */
  toWrite(): void;
  /** To work, in this very worktree. */
  toWorkOn(assignment: Pick<AgentAssignment, 'work' | 'worktree'>): Promise<void>;
}

/**
 * A runtime that starts no agent in a repository the human does not trust or that is not there, and
 * in nothing but a worktree of that repository. Nothing should ask it to, since nothing there moves
 * on the board: this is the one door every call to Claude comes through, and it is shut whatever
 * else goes wrong.
 */
export class TrustedRuntime extends AgentRuntime {
  constructor(
    private readonly runtime: AgentRuntime,
    private readonly permit: Permit,
  ) {
    super();
  }

  check(): Promise<RuntimeCheck> {
    return this.runtime.check();
  }

  models(directory: string | null): Promise<Models> {
    return this.runtime.models(directory);
  }

  followPlan(told: (usage: PlanUsage | null) => void): () => void {
    return this.runtime.followPlan(told);
  }

  async write(request: WritingRequest, until: AbortSignal): Promise<string> {
    this.permit.toWrite();
    return this.runtime.write(request, until);
  }

  async start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession> {
    await this.permit.toWorkOn(assignment);
    return this.runtime.start(assignment, listener);
  }

  async resume(
    assignment: AgentAssignment,
    reference: string,
    listener: AgentListener,
  ): Promise<AgentSession> {
    await this.permit.toWorkOn(assignment);
    return this.runtime.resume(assignment, reference, listener);
  }
}
