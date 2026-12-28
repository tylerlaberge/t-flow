import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { WakeWatch } from '../../../src/agents/claude/wake-watch.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('an agent that waits for what it left running', () => {
  test('is said to have stopped after half an hour, and not before', () => {
    const didNotWake = vi.fn();
    new WakeWatch(didNotWake).begin();

    vi.advanceTimersByTime(29 * MINUTE);
    expect(didNotWake).not.toHaveBeenCalled();
    vi.advanceTimersByTime(MINUTE);
    expect(didNotWake).toHaveBeenCalledTimes(1);
  });

  test('is said to have stopped when nothing runs any more and it does not wake', () => {
    const didNotWake = vi.fn();
    const watch = new WakeWatch(didNotWake);
    watch.begin();

    watch.nothingRuns();
    vi.advanceTimersByTime(10 * SECOND);

    expect(didNotWake).toHaveBeenCalledTimes(1);
  });

  test('is no longer watched once it woke', () => {
    const didNotWake = vi.fn();
    const watch = new WakeWatch(didNotWake);
    watch.begin();
    watch.nothingRuns();

    watch.end();
    vi.advanceTimersByTime(60 * MINUTE);

    expect(didNotWake).not.toHaveBeenCalled();
  });
});

test('an agent that is at work is not watched, whatever of its own ends', () => {
  const didNotWake = vi.fn();
  new WakeWatch(didNotWake).nothingRuns();

  vi.advanceTimersByTime(60 * MINUTE);

  expect(didNotWake).not.toHaveBeenCalled();
});
