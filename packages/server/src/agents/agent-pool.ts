import type { WorkRepository } from '../board/work.repository.js';
import type { HeavyPrograms } from '../heavy/heavy-programs.js';
import type { ModelChoice } from '../models/model-choice.js';
import type { Log } from '../system/log.js';
import type { AgentOrder } from '../work/follow-ups.js';
import type { AgentListener, AgentRuntime, AgentSession } from './agent-runtime.js';

/**
 * The agents that are alive in this server, one for each piece of work that has needed one.
 * Orders for an agent are carried out one after the other, in the order they were given. An
 * agent that is not here yet is started, or picked up from what an earlier server stored.
 */
export class AgentPool {
  private readonly sessions = new Map<string, AgentSession>();
  private readonly lines = new Map<string, Promise<void>>();

  constructor(
    private readonly runtime: AgentRuntime,
    private readonly works: WorkRepository,
    private readonly modelChoice: ModelChoice,
    private readonly heavy: Pick<HeavyPrograms, 'shellOf'>,
    /** Who hears what the agent of a piece of work reports. */
    private readonly listenerOf: (work: string) => AgentListener,
    private readonly log: Log,
  ) {}

  /** Carries an order out, after every order given before it for the same work. */
  async carryOut(order: AgentOrder): Promise<void> {
    const before = this.lines.get(order.work) ?? Promise.resolve();
    const outcome = before.then(() => this.obey(order));
    this.lines.set(
      order.work,
      outcome.then(() => undefined),
    );
    const failure = await outcome;
    // The failure is told once the line has moved on, since telling it is a move of its own.
    if (failure !== null) await this.listenerOf(order.work).failed(failure);
  }

  /** Ends every agent, when the server stops. */
  async stopAll(): Promise<void> {
    const sessions = [...this.sessions.values()];
    this.sessions.clear();
    await Promise.allSettled(sessions.map((session) => session.stop()));
  }

  /** Does what the order says. Gives why the agent could not be reached, or `null` when it was. */
  private async obey(order: AgentOrder): Promise<string | null> {
    try {
      await this.perform(order);
      return null;
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      if (order.kind === 'interrupt' || order.kind === 'dismiss') {
        this.log.error(`The agent of "${order.work}" could not be stopped.`, error);
        return null;
      }
      return why;
    }
  }

  private async perform(order: AgentOrder): Promise<void> {
    switch (order.kind) {
      case 'instruct':
        return (await this.sessionOf(order.work)).instruct(order.text);
      case 'tell':
        return (await this.sessionOf(order.work)).tell(order.message);
      case 'answer':
        return (await this.sessionOf(order.work)).answer(order.question, order.answer);
      case 'interrupt':
        return this.sessions.get(order.work)?.interrupt();
      case 'dismiss': {
        const session = this.sessions.get(order.work);
        this.sessions.delete(order.work);
        return session?.stop();
      }
      default: {
        const unknown: never = order;
        return unknown;
      }
    }
  }

  /** The agent of a piece of work: the one alive here, or one started or picked up now. */
  private async sessionOf(work: string): Promise<AgentSession> {
    const alive = this.sessions.get(work);
    if (alive) return alive;
    const record = this.works.find(work);
    if (!record || record.worktree === null) {
      throw new Error('This work has no worktree for an agent to work in.');
    }
    const { title, usage } = record;
    const worktree = record.worktree;
    const model = this.modelChoice.of(record).asked;
    const shell = this.heavy.shellOf(work);
    const assignment = { work, title, worktree, model, usage, shell };
    const listener = this.listenerOf(work);
    const session =
      record.agentReference === null
        ? await this.runtime.start(assignment, listener)
        : await this.runtime.resume(assignment, record.agentReference, listener);
    this.sessions.set(work, session);
    this.works.keepAgentReference(work, session.reference);
    return session;
  }
}
