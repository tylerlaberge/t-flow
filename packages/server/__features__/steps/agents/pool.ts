import { AgentPool } from '../../../src/agents/agent-pool.js';
import {
  type AgentAssignment,
  AgentRuntime,
  AgentSession,
  type Instruction,
  type RuntimeCheck,
} from '../../../src/agents/agent-runtime.js';
import { ModelChoice } from '../../../src/models/model-choice.js';
import type { AgentOrder } from '../../../src/work/follow-ups.js';
import { twoStageFlow } from '../../fakes/flows.js';
import { RecordingListener } from '../../fakes/recording-listener.js';

/** How an agent ends. */
type Ending = () => Promise<void>;

/**
 * The agents that T-Flow has, by themselves: with no server, no worktree and no Claude. A step says which
 * worktrees are not there. What becomes of the agents is in `happened`.
 */
export class PoolByItself {
  readonly happened: string[] = [];
  readonly logged: string[] = [];
  /** The work that each of those is about, as the log was told. `null`: it was told of none. */
  readonly loggedAbout: (string | null)[] = [];
  /** What each agent was started with. */
  readonly assignments: AgentAssignment[] = [];
  /** How often T-Flow looked for the worktree of some work. */
  worktreesLookedFor = 0;
  /** Why there is no worktree for the agent of some work. */
  readonly missing = new Map<string, Error>();
  ending: Ending = async () => {};
  /** What an agent is told of its work when it has to begin anew. */
  introduction = 'You take over this work.';
  private readonly listeners = new Map<string, RecordingListener>();
  private readonly pool = new AgentPool({
    runtime: new ScriptedRuntime(this),
    works: {
      find: (id) => ({
        title: id,
        usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
        agentReference: null,
        modelPicked: null,
        flow: twoStageFlow(),
      }),
      keepAgentReference: () => {},
    },
    modelChoice: new ModelChoice(null),
    heavy: { shellOf: () => undefined },
    workplaces: {
      forAgent: async (id) => {
        this.worktreesLookedFor += 1;
        const why = this.missing.get(id);
        if (why) throw why;
        return `/worktrees/${id}`;
      },
      isGone: async (id) => this.missing.has(id),
    },
    introductionOf: () => ({ text: this.introduction, holdsOutsideText: false }),
    listenerOf: (id) => this.listenerOf(id),
    log: {
      error: (message: string, _cause?: unknown, work?: string) => {
        this.logged.push(message);
        this.loggedAbout.push(work ?? null);
      },
    },
  });

  carryOut(order: AgentOrder): Promise<void> {
    return this.pool.carryOut(order);
  }

  putOff(order: AgentOrder): Promise<void> {
    return this.pool.putOff(order);
  }

  /** What T-Flow is told of the agent of this work. */
  listenerOf(work: string): RecordingListener {
    const known = this.listeners.get(work) ?? new RecordingListener();
    this.listeners.set(work, known);
    return known;
  }
}

/** Its agents do nothing but hear what they are told, and end as the scenario says. */
class ScriptedRuntime extends AgentRuntime {
  constructor(private readonly pool: PoolByItself) {
    super();
  }

  async check(): Promise<RuntimeCheck> {
    return { ok: true, text: 'ready' };
  }

  async models() {
    return { default: null, models: [] };
  }

  followPlan(): () => void {
    return () => {};
  }

  async write(): Promise<string> {
    return '';
  }

  async start(assignment: AgentAssignment): Promise<AgentSession> {
    this.pool.assignments.push(assignment);
    return new ScriptedAgent(assignment.work, this.pool);
  }

  async resume(assignment: AgentAssignment): Promise<AgentSession> {
    return this.start(assignment);
  }
}

class ScriptedAgent extends AgentSession {
  readonly reference = 'scripted';

  constructor(
    private readonly work: string,
    private readonly pool: PoolByItself,
  ) {
    super();
  }

  async instruct({ text }: Instruction): Promise<void> {
    this.hears(text);
  }

  async tell({ text }: { text: string }): Promise<void> {
    this.hears(text);
  }

  async answer(): Promise<void> {
    this.hears('an answer');
  }

  async interrupt(): Promise<void> {
    this.pool.happened.push(`the agent of "${this.work}" is stopped`);
  }

  async stop(): Promise<void> {
    this.pool.happened.push(`the agent of "${this.work}" is ended`);
    await this.pool.ending();
  }

  private hears(text: string): void {
    this.pool.happened.push(`the agent of "${this.work}" hears "${text}"`);
  }
}
