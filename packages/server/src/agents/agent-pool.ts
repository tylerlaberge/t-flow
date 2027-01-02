import type { WorkRepository } from '../board/work.repository.js';
import type { HeavyPrograms } from '../heavy/heavy-programs.js';
import type { ModelChoice } from '../models/model-choice.js';
import type { Workplaces } from '../repositories/workplaces.js';
import type { Log } from '../system/log.js';
import type { AgentOrder } from '../work/follow-ups.js';
import { Instructions } from '../work/instructions.js';
import type { WorkRecord } from '../work/work-record.js';
import type {
  AgentAssignment,
  AgentListener,
  AgentRuntime,
  AgentSession,
  Instruction,
} from './agent-runtime.js';
import { NotNow } from './not-now.js';

/** What the pool must know of a piece of work to staff it. */
type StaffedWork = Pick<WorkRecord, 'title' | 'usage' | 'agentReference' | 'modelPicked' | 'flow'>;

/** Where the pool finds the work, and keeps whom it staffed it with. */
export interface StaffedWorks extends Pick<WorkRepository, 'keepAgentReference'> {
  find(id: string): StaffedWork | undefined;
}

/** What the pool staffs work with. */
export interface AgentPoolParts {
  runtime: AgentRuntime;
  works: StaffedWorks;
  modelChoice: ModelChoice;
  heavy: Pick<HeavyPrograms, 'shellOf'>;
  /**
   * Says in which worktree the agent of a piece of work works, or throws when it can in none. `isGone`: the
   * one it was in is not there any more, for certain.
   */
  workplaces: Pick<Workplaces, 'forAgent' | 'isGone'>;
  /** The work itself, for an agent that has lost the session it did it in. */
  introductionOf: (work: string) => Instruction;
  /** Who hears what the agent of a piece of work reports. */
  listenerOf: (work: string) => AgentListener;
  log: Log;
}

/**
 * The agents that are alive in this server, one for each piece of work that has needed one.
 * Orders for an agent are carried out one after the other, in the order they were given. An
 * agent that is not here yet is started, or picked up from what an earlier server stored.
 */
export class AgentPool {
  private readonly sessions = new Map<string, AgentSession>();
  private readonly lines = new Map<string, Promise<void>>();
  private readonly instructions = new Instructions();

  constructor(private readonly parts: AgentPoolParts) {}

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
    if (failure === null) return;
    if (failure instanceof NotNow) return this.putOff(order);
    const why = failure instanceof Error ? failure.message : String(failure);
    await this.parts.listenerOf(order.work).failed(why, this.untoldBy(order));
  }

  /** Has what this order tells an agent kept for later: none runs in the repository of its work now. */
  async putOff(order: AgentOrder): Promise<void> {
    const untold = this.untoldBy(order);
    if (untold) await this.parts.listenerOf(order.work).couldNotHear(untold);
  }

  /** Ends every agent, when the server stops. */
  async stopAll(): Promise<void> {
    const sessions = [...this.sessions.values()];
    this.sessions.clear();
    await Promise.allSettled(sessions.map((session) => session.stop()));
  }

  /** Does what the order says. Gives why the agent could not be reached, or `null` when it was. */
  private async obey(order: AgentOrder): Promise<unknown> {
    try {
      await this.perform(order);
      return null;
    } catch (error) {
      if (order.kind !== 'interrupt') return error;
      this.couldNotStop(order.work, error);
      return null;
    }
  }

  /** What an agent does not hear when this order does not reach it. */
  private untoldBy(order: AgentOrder): Instruction | undefined {
    switch (order.kind) {
      case 'instruct':
        return order.instruction;
      case 'tell':
        return this.instructions.ofUnreadMessage(order.message);
      case 'answer':
        return this.instructions.ofUnheardAnswer(order.question, order.answer);
      case 'interrupt':
      case 'dismiss':
        return undefined;
      default: {
        const unknown: never = order;
        return unknown;
      }
    }
  }

  private async perform(order: AgentOrder): Promise<void> {
    switch (order.kind) {
      case 'instruct':
        return (await this.sessionOf(order.work)).instruct(order.instruction);
      case 'tell':
        return (await this.sessionOf(order.work)).tell(order.message);
      case 'answer':
        return (await this.sessionOf(order.work)).answer(order.question, order.answer);
      case 'interrupt':
        return this.sessions.get(order.work)?.interrupt();
      case 'dismiss':
        // Nothing waits for its end. An agent that did the last step is still in the call that
        // handed it over, and that call waits for this order to be carried out.
        this.letGo(order.work);
        return;
      default: {
        const unknown: never = order;
        return unknown;
      }
    }
  }

  private couldNotStop(work: string, error: unknown): void {
    this.parts.log.error(`The agent of "${work}" could not be stopped.`, error, work);
  }

  /** Ends the agent of a piece of work, and waits for nothing. */
  private letGo(work: string): void {
    const session = this.sessions.get(work);
    this.sessions.delete(work);
    void session?.stop().catch((error: unknown) => this.couldNotStop(work, error));
  }

  /** The agent of a piece of work: the one alive here, or one started or picked up now. */
  private async sessionOf(work: string): Promise<AgentSession> {
    const { runtime, works, modelChoice, heavy, workplaces } = this.parts;
    const alive = this.sessions.get(work);
    if (alive && !(await workplaces.isGone(work))) return alive;
    // Whoever deleted the folder it was in has put an end to what it was doing there.
    if (alive) this.letGo(work);
    const worktree = await workplaces.forAgent(work);
    const record = works.find(work);
    if (!record) throw new Error('This work was taken off the board.');
    const { title, usage } = record;
    const model = modelChoice.of(record).asked;
    const shell = heavy.shellOf(work);
    const { introductionOf } = this.parts;
    const assignment: AgentAssignment = {
      work,
      title,
      worktree,
      model,
      usage,
      shell,
      // The work has moved on by the time that an agent may need it.
      get introduction() {
        return introductionOf(work);
      },
    };
    const listener = this.parts.listenerOf(work);
    const session =
      record.agentReference === null
        ? await runtime.start(assignment, listener)
        : await runtime.resume(assignment, record.agentReference, listener);
    this.sessions.set(work, session);
    works.keepAgentReference(work, session.reference);
    return session;
  }
}
