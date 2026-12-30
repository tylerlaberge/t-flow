import { Clock } from '../../src/system/clock.js';

/** A clock that moves on by a second each time it is read, from a day chosen for the tests. */
export class TickingClock extends Clock {
  private time = Date.UTC(2026, 11, 27, 9, 0, 0);

  now(): Date {
    this.time += 1_000;
    return new Date(this.time);
  }
}
