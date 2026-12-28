import type { Clock } from '../system/clock.js';
import type { PlanHold } from './plan-hold.js';

/** The longest one timer runs. A computer that slept is late by no more than this. */
const LOOK_EVERY_MS = 60_000;

/** Watches the hold that stands, and says when it is over. */
export class HoldWatch {
  private hold: PlanHold | null = null;
  private timer: NodeJS.Timeout | undefined;
  private over: (() => void) | null = null;

  constructor(private readonly clock: Clock) {}

  /** Begins to watch, with the hold an earlier server left. `over` is called when a hold ends. */
  follow(hold: PlanHold | null, over: () => void): void {
    this.over = over;
    this.watch(hold);
  }

  /** This hold stands from now on. `null`: none does. */
  watch(hold: PlanHold | null): void {
    clearTimeout(this.timer);
    this.hold = hold;
    if (hold === null || this.over === null) return;
    const left = Date.parse(hold.until) - this.clock.now().getTime();
    this.lookIn(Math.max(0, Math.min(left, LOOK_EVERY_MS)));
  }

  stop(): void {
    this.over = null;
    clearTimeout(this.timer);
  }

  private lookIn(milliseconds: number): void {
    this.timer = setTimeout(() => this.look(), milliseconds);
    this.timer.unref();
  }

  /** A hold that is over is said to be until it is gone: ending it may fail once. */
  private look(): void {
    if (!this.hold?.isOver(this.clock.now())) {
      this.watch(this.hold);
      return;
    }
    this.lookIn(LOOK_EVERY_MS);
    this.over?.();
  }
}
