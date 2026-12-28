import { randomBytes } from 'node:crypto';
import type { Clock } from '../system/clock.js';

const PASS_BYTES = 32;
/** Time enough for a browser to start, on a slow machine too. */
const GOOD_FOR_MS = 2 * 60_000;

/**
 * Passes, each of which gives one browser the key, once and soon. The address a browser is
 * started with is an argument of a running program: every user of the machine can read it, for as
 * long as the browser runs. So that address holds a pass, which by then is worth nothing.
 */
export class Passes {
  /** Until when each pass is good. */
  private readonly good = new Map<string, number>();

  constructor(private readonly clock: Clock) {}

  issue(): string {
    const pass = randomBytes(PASS_BYTES).toString('base64url');
    this.good.set(pass, this.clock.now().getTime() + GOOD_FOR_MS);
    return pass;
  }

  /** Takes a pass, which is then used up. False: it was never issued, was used, or is too old. */
  take(shown: string): boolean {
    const until = this.good.get(shown);
    this.good.delete(shown);
    return until !== undefined && this.clock.now().getTime() < until;
  }
}
