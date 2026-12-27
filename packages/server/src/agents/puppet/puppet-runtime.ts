import type { IdGenerator } from '../../system/id-generator.js';
import {
  type AgentAssignment,
  type AgentListener,
  AgentRuntime,
  type AgentSession,
  type RuntimeCheck,
} from '../agent-runtime.js';
import { PuppetAgent } from './puppet-agent.js';

/**
 * Runs puppets in place of Claude, for the tests: every agent is one a test drives through the
 * puppet control route. Everything else in the server is what runs with Claude.
 */
export class PuppetRuntime extends AgentRuntime {
  private readonly agents = new Map<string, PuppetAgent>();

  constructor(private readonly ids: IdGenerator) {
    super();
  }

  async check(): Promise<RuntimeCheck> {
    return { ok: true, text: 'puppet agents, driven by tests' };
  }

  async start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession> {
    return this.puppetFor(assignment.work, listener);
  }

  /** A puppet remembers nothing between servers: picking one up is making it anew. */
  async resume(
    assignment: AgentAssignment,
    _reference: string,
    listener: AgentListener,
  ): Promise<AgentSession> {
    return this.puppetFor(assignment.work, listener);
  }

  /** The puppet that is the agent of a piece of work, if that agent is alive. */
  agentOf(work: string): PuppetAgent | undefined {
    return this.agents.get(work);
  }

  private puppetFor(work: string, listener: AgentListener): PuppetAgent {
    const puppet = new PuppetAgent(work, listener, this.ids, () => this.agents.delete(work));
    this.agents.set(work, puppet);
    return puppet;
  }
}
