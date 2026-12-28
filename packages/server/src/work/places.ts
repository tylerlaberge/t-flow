import type { ReachedLimit } from '../agents/agent-runtime.js';
import { PlanHold } from '../limits/plan-hold.js';

/**
 * The places agents run in: only so many at once, and a queue behind them. An agent holds a
 * place while it works or waits for an answer. While a limit of the plan is reached no place is
 * given out, since Claude would refuse whoever took it.
 */
export class Places {
  constructor(
    readonly limit: number,
    /** How many places are held now. */
    private held: number,
    /** The last ticket given out to queued work. */
    private lastTicket: number,
    /** The hold a reached limit puts on every place, if one stands. */
    private standing: PlanHold | null = null,
  ) {}

  /**
   * The places as they are for work whose repository no agent runs in now: none is free, and what
   * the work held is nothing to the others.
   */
  apart(): Places {
    return new Places(0, 0, this.lastTicket, this.standing);
  }

  get hold(): PlanHold | null {
    return this.standing;
  }

  get running(): number {
    return this.held;
  }

  /** True while another agent may start within the limit. */
  get free(): boolean {
    return this.standing === null && this.held < this.limit;
  }

  /** Claude refused an agent: no other starts before the limit resets. */
  close(limit: ReachedLimit, now: Date): PlanHold {
    const next = PlanHold.from(limit, now);
    this.standing = this.standing?.followedBy(next, now) ?? next;
    return this.standing;
  }

  /** Claude answers again, or should by now. */
  open(): void {
    this.standing = null;
  }

  /** An agent starts. Over the limit too, when the human starts queued work now. */
  take(): void {
    this.held += 1;
  }

  give(): void {
    this.held -= 1;
  }

  /** A ticket for the back of the queue: work starts in the order of its tickets. */
  ticket(): number {
    this.lastTicket += 1;
    return this.lastTicket;
  }
}
