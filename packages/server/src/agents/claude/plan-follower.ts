import type { PlanUsage } from '@t-flow/contract';
import type { Log } from '../../system/log.js';
import { inTime } from './in-time.js';
import { PlanLimits } from './plan-limits.js';

/** How often the limits are read. */
const EVERY_MS = 2 * 60_000;
/** While no agent's process runs, they are read only once in so many times. */
const ONCE_IN = 5;
const ANSWER_WITHIN_MS = 30_000;

/** Where the limits can be asked for. None of it calls the model. */
export interface PlanSources {
  /** Asks a process that runs already. `null`: none does. */
  running(): Promise<unknown> | null;
  /** Starts a process only to ask it. */
  started(): Promise<unknown>;
}

/**
 * Follows how much of the plan's limits is used. The agents are not all that counts against
 * them, so the limits are read again and again, for as long as T-Flow runs. An answer that does
 * not come is let pass once, and then the limits are not known any more: old ones would mislead.
 */
export class PlanFollower {
  private readonly limits = new PlanLimits();
  private next: NodeJS.Timeout | undefined;
  private isStopped = false;
  private missed = 0;
  private sinceRead = 0;

  constructor(
    private readonly sources: PlanSources,
    private readonly told: (usage: PlanUsage | null) => void,
    private readonly log: Log,
  ) {}

  start(): void {
    void this.read(this.sources.running() ?? this.sources.started());
  }

  stop(): void {
    this.isStopped = true;
    clearTimeout(this.next);
  }

  private readAgain(): void {
    this.sinceRead += 1;
    const running = this.sources.running();
    if (running !== null) void this.read(running);
    else if (this.sinceRead >= ONCE_IN) void this.read(this.sources.started());
    else this.waitForNext();
  }

  private async read(asked: Promise<unknown>): Promise<void> {
    this.sinceRead = 0;
    try {
      const usage = this.limits.read(await inTime(asked, ANSWER_WITHIN_MS));
      this.missed = 0;
      if (!this.isStopped) this.told(usage);
    } catch (error) {
      if (!this.isStopped) this.miss(error);
    }
    this.waitForNext();
  }

  /** An answer did not come. That is logged once, and not again until one has come. */
  private miss(error: unknown): void {
    this.missed += 1;
    if (this.missed !== 2) return;
    this.log.error('Claude Code did not say how much of the plan is used.', error);
    this.told(null);
  }

  private waitForNext(): void {
    if (this.isStopped) return;
    this.next = setTimeout(() => this.readAgain(), EVERY_MS);
    this.next.unref();
  }
}
