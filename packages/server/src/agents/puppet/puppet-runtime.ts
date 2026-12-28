import type { Models, PlanUsage } from '@t-flow/contract';
import type { IdGenerator } from '../../system/id-generator.js';
import {
  type AgentAssignment,
  type AgentListener,
  AgentRuntime,
  type AgentSession,
  type RuntimeCheck,
  type WritingRequest,
} from '../agent-runtime.js';
import { PuppetAgent } from './puppet-agent.js';
import { PUPPET_MODELS } from './puppet-models.js';
import { PuppetShell } from './puppet-shell.js';
import { PuppetWriter } from './puppet-writer.js';

/**
 * Runs puppets in place of Claude, for the tests: every agent is one a test drives through the
 * puppet control route. Everything else in the server is what runs with Claude.
 */
export class PuppetRuntime extends AgentRuntime {
  /** What writes in place of Claude, for a test to say what. */
  readonly writer = new PuppetWriter();
  private readonly agents = new Map<string, PuppetAgent>();
  private tellOfPlan: ((usage: PlanUsage | null) => void) | null = null;

  constructor(private readonly ids: IdGenerator) {
    super();
  }

  async check(): Promise<RuntimeCheck> {
    return { ok: true, text: 'puppet agents, driven by tests' };
  }

  async models(): Promise<Models> {
    return PUPPET_MODELS;
  }

  /** Puppets have no plan, until a test says otherwise. */
  followPlan(told: (usage: PlanUsage | null) => void): () => void {
    this.tellOfPlan = told;
    return () => {
      this.tellOfPlan = null;
    };
  }

  /** Has the plan be used this far, as a test asks. */
  planUses(usage: PlanUsage | null): void {
    this.tellOfPlan?.(usage);
  }

  write(request: WritingRequest, until: AbortSignal): Promise<string> {
    return this.writer.write(request.text, until);
  }

  async start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession> {
    return this.puppetFor(assignment, listener);
  }

  /** A puppet remembers nothing between servers: picking one up is making it anew. */
  async resume(
    assignment: AgentAssignment,
    _reference: string,
    listener: AgentListener,
  ): Promise<AgentSession> {
    return this.puppetFor(assignment, listener);
  }

  /** The puppet that is the agent of a piece of work, if that agent is alive. */
  agentOf(work: string): PuppetAgent | undefined {
    return this.agents.get(work);
  }

  private puppetFor(assignment: AgentAssignment, listener: AgentListener): PuppetAgent {
    const { work, model } = assignment;
    const forget = () => this.agents.delete(work);
    const shell = new PuppetShell(assignment);
    const named = this.idOf(model);
    const puppet = new PuppetAgent(assignment, named, shell, listener, this.ids, forget);
    this.agents.set(work, puppet);
    return puppet;
  }

  /** The exact model a name comes to, as Claude Code would work it out. */
  private idOf(named: string | null): string {
    const { default: fallback, models } = PUPPET_MODELS;
    const asked = named ?? fallback ?? '';
    return models.find((model) => model.alias === asked)?.id ?? asked;
  }
}
