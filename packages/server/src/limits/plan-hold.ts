import type { ReachedLimit } from '../agents/agent-runtime.js';

/** How long to wait before trying again when nobody can say when a limit resets. */
const TRY_AGAIN_AFTER_MS = 15 * 60_000;
/** And when it should have reset already: the clock here and Claude's differ a little. */
const CLOCKS_DIFFER_MS = 60_000;

/**
 * A limit of the human's Claude plan is reached. While this stands no agent is started, since
 * Claude would refuse it too.
 */
export class PlanHold {
  constructor(
    /** `null`: Claude did not say which limit. */
    readonly which: ReachedLimit['which'],
    /** When the limit resets. `null`: Claude did not say. */
    readonly resetsAt: string | null,
    /** When the agents try again. */
    readonly until: string,
  ) {}

  static from(limit: ReachedLimit, now: Date): PlanHold {
    return new PlanHold(limit.which, limit.resetsAt, PlanHold.end(limit.resetsAt, now));
  }

  /** The hold that stands once another agent was refused too: the one that knows more, then the newer. */
  followedBy(next: PlanHold, now: Date): PlanHold {
    const knowsMore = this.resetsAt !== null && next.resetsAt === null;
    return knowsMore && !this.isOver(now) ? this : next;
  }

  isOver(now: Date): boolean {
    return now.getTime() >= Date.parse(this.until);
  }

  /** The limit as a person says it: "5-hour Claude limit". */
  get name(): string {
    return this.which === null ? 'Claude limit' : `${this.which} Claude limit`;
  }

  private static end(resetsAt: string | null, now: Date): string {
    if (resetsAt !== null && Date.parse(resetsAt) > now.getTime()) return resetsAt;
    const wait = resetsAt === null ? TRY_AGAIN_AFTER_MS : CLOCKS_DIFFER_MS;
    return new Date(now.getTime() + wait).toISOString();
  }
}
