import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { HoldWatch } from '../../src/limits/hold-watch.js';
import { PlanHold } from '../../src/limits/plan-hold.js';
import { SystemClock } from '../../src/system/clock.js';

const MINUTE = 60_000;

describe('watching a hold', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-28T04:25:00.000Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const inMinutes = (minutes: number) => {
    const resetsAt = new Date(Date.now() + minutes * MINUTE).toISOString();
    return PlanHold.from({ which: '5-hour', resetsAt }, new Date());
  };

  test('says that it is over when it is, and not before', () => {
    const over = vi.fn();
    new HoldWatch(new SystemClock()).follow(inMinutes(75), over);

    vi.advanceTimersByTime(75 * MINUTE - 1);
    expect(over).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(over).toHaveBeenCalledTimes(1);
  });

  test('says so at once when it was over before the server started', () => {
    const over = vi.fn();
    const hold = inMinutes(5);
    vi.setSystemTime(Date.now() + 60 * MINUTE);

    new HoldWatch(new SystemClock()).follow(hold, over);
    vi.advanceTimersByTime(0);

    expect(over).toHaveBeenCalledTimes(1);
  });

  test('notices within a minute when the computer slept through the reset', () => {
    const over = vi.fn();
    new HoldWatch(new SystemClock()).follow(inMinutes(75), over);

    vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);
    vi.advanceTimersByTime(MINUTE);

    expect(over).toHaveBeenCalledTimes(1);
  });

  test('says so again every minute until the hold is gone', () => {
    const over = vi.fn();
    const watch = new HoldWatch(new SystemClock());
    watch.follow(inMinutes(1), over);

    vi.advanceTimersByTime(3 * MINUTE);
    expect(over).toHaveBeenCalledTimes(3);

    watch.watch(null);
    vi.advanceTimersByTime(10 * MINUTE);
    expect(over).toHaveBeenCalledTimes(3);
  });
});
