import { AsyncLocalStorage } from 'node:async_hooks';
import { vi } from 'vitest';
import { Clock } from '../../src/system/clock.js';

const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };

/**
 * The time of a scenario about waiting. It stands still until a step has it pass, for all that is run `inside`.
 * Whatever else runs keeps the real time: above all the runner of the scenarios, which ends a slow step.
 */
export class HeldTime extends Clock {
  private readonly place = new AsyncLocalStorage<true>();
  private passed = Date.UTC(2026, 11, 28, 9, 0, 0);

  constructor() {
    super();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const held = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
    const here = () => (this.place.getStore() ? held : real);
    const setTimer = (...timer: Parameters<typeof setTimeout>) => here().setTimeout(...timer);
    Object.assign(globalThis, { setTimeout: setTimer });
    globalThis.clearTimeout = (timer) => here().clearTimeout(timer);
  }

  now(): Date {
    return new Date(this.passed);
  }

  inside<Result>(run: () => Result): Result {
    return this.place.run(true, run);
  }

  async pass(milliseconds: number): Promise<void> {
    this.passed += milliseconds;
    await this.inside(() => vi.advanceTimersByTimeAsync(milliseconds));
  }

  /** The computer sleeps this long: the clock goes on meanwhile, and no timer does. */
  sleep(milliseconds: number): void {
    this.passed += milliseconds;
  }

  release(): void {
    vi.useRealTimers();
    Object.assign(globalThis, real);
  }
}
