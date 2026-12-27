import type { WorkState } from '@t-flow/contract';
import { HOLDS_A_PLACE, NEEDS_YOU } from './standing.js';

/** The board counted: how many agents run, how much work queues, how much waits on the human. */
export class Headcount {
  readonly running: number;
  readonly queued: number;
  readonly needsYou: number;

  /** `byState` is how many pieces of work are in each state. */
  constructor(byState: ReadonlyMap<WorkState, number>) {
    let running = 0;
    let needsYou = 0;
    for (const [state, count] of byState) {
      if (HOLDS_A_PLACE[state]) running += count;
      if (NEEDS_YOU[state]) needsYou += count;
    }
    this.running = running;
    this.needsYou = needsYou;
    this.queued = byState.get('queued') ?? 0;
  }
}
