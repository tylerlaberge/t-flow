import { describe, expect, test } from 'vitest';
import { Passes } from '../../src/access/passes.js';
import { Clock } from '../../src/system/clock.js';

/** A clock that stands until a test moves it on. */
class SetClock extends Clock {
  private time = Date.UTC(2026, 11, 27, 9, 0, 0);

  now(): Date {
    return new Date(this.time);
  }

  passes(seconds: number): void {
    this.time += seconds * 1000;
  }
}

describe('a pass', () => {
  test('is taken once', () => {
    const passes = new Passes(new SetClock());
    const pass = passes.issue();

    expect(passes.take(pass)).toBe(true);
    expect(passes.take(pass)).toBe(false);
  });

  test('is taken for two minutes, and no longer', () => {
    const clock = new SetClock();
    const passes = new Passes(clock);
    const [soon, late] = [passes.issue(), passes.issue()];

    clock.passes(119);
    expect(passes.take(soon)).toBe(true);
    clock.passes(2);

    expect(passes.take(late)).toBe(false);
  });

  test('is one of its own each time, and nothing else is taken for it', () => {
    const passes = new Passes(new SetClock());
    const pass = passes.issue();

    expect(passes.issue()).not.toBe(pass);
    for (const shown of ['', `${pass}A`, pass.slice(1), 'A'.repeat(43)]) {
      expect(passes.take(shown)).toBe(false);
    }
    expect(passes.take(pass)).toBe(true);
  });
});
