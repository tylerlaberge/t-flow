import type { ReachedLimit } from '../agents/agent-runtime.js';
import { PlanHold } from '../limits/plan-hold.js';

/**
 * The places agents run in: only so many at once, and a queue behind them. An agent holds a
 * place while it works or waits for an answer. While a limit of the plan is reached no place is
 * given out, since Claude would refuse whoever took it.
 *
 * More places may be held than there are. The human may give one beyond the limit, to one piece of
 * work, and that is nothing to the others. Or boards come together whose agents ask more questions than
 * there are places: then whoever is answered queues, until no more are held than there may be.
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
    /** How many of the places that are held the human gave beyond the limit. */
    private beyond = 0,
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

  /** True while no more hold a place than there may be, but for those the human gave one beyond that. */
  get areEnough(): boolean {
    return this.held - this.beyond <= this.limit;
  }

  /** How many places there are for some that hold one each, beside all others that do. */
  roomFor(some: number): number {
    return this.limit - (this.held - this.beyond - some);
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

  /** An agent starts. `isBeyond`: over the limit, when the human starts queued work now. */
  take(isBeyond = false): void {
    this.held += 1;
    if (isBeyond) this.beyond += 1;
  }

  give(wasBeyond = false): void {
    this.held -= 1;
    if (wasBeyond) this.beyond -= 1;
  }

  /** A ticket for the back of the queue: work starts in the order of its tickets. */
  ticket(): number {
    this.lastTicket += 1;
    return this.lastTicket;
  }
}
