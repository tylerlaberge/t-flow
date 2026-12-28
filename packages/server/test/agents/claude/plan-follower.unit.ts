import type { PlanUsage } from '@t-flow/contract';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { PlanFollower } from '../../../src/agents/claude/plan-follower.js';
import type { Log } from '../../../src/system/log.js';
import { planUsageAnswer } from './recorded-messages.js';

// The limits are read again and again, of an agent's own process when one runs, and seldom
// otherwise, since a process then has to be started for it.

const MINUTE = 60_000;
const DOWN = () => Promise.reject(new Error('no answer'));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** A follower over sources a test can change, with what it told, logged and asked for. */
function follow(sources: { running?: () => Promise<unknown>; started?: () => Promise<unknown> }) {
  const told: (PlanUsage | null)[] = [];
  const logged: string[] = [];
  const asked = { running: 0, started: 0 };
  const now = { started: async () => planUsageAnswer() as unknown, ...sources };
  const log: Log = { error: (message) => void logged.push(message) };
  const follower = new PlanFollower(
    {
      running: () => {
        if (!now.running) return null;
        asked.running += 1;
        return now.running();
      },
      started: () => {
        asked.started += 1;
        return now.started();
      },
    },
    (usage) => told.push(usage),
    log,
  );
  follower.start();
  return { follower, told, logged, asked, now };
}

describe('the limits of the plan', () => {
  test('are told as soon as they are read, when T-Flow starts', async () => {
    const { told, asked } = follow({});

    await vi.advanceTimersByTimeAsync(0);

    expect(told).toMatchObject([{ fiveHour: { percent: 28 }, week: { percent: 40 } }]);
    expect(asked).toEqual({ running: 0, started: 1 });
  });

  test('are asked of an agent that runs, every two minutes', async () => {
    const { asked } = follow({ running: async () => planUsageAnswer() });

    await vi.advanceTimersByTimeAsync(6 * MINUTE);

    expect(asked).toEqual({ running: 4, started: 0 });
  });

  test('are read only every ten minutes while no agent runs', async () => {
    const { asked } = follow({});

    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    expect(asked).toEqual({ running: 0, started: 3 });
  });

  test('stand when one answer does not come, and are not known after a second', async () => {
    const { told, logged, now } = follow({ running: async () => planUsageAnswer() });
    await vi.advanceTimersByTimeAsync(0);
    now.running = DOWN;

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const afterOne = [...told];
    await vi.advanceTimersByTimeAsync(6 * MINUTE);

    expect(afterOne).toHaveLength(1);
    expect(told.slice(1)).toEqual([null]);
    expect(logged).toEqual(['Claude Code did not say how much of the plan is used.']);
  });

  test('are known again once an answer comes', async () => {
    const { told, now } = follow({ running: DOWN });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    now.running = async () => planUsageAnswer();

    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(told).toMatchObject([null, { fiveHour: { percent: 28 } }]);
  });

  test('do not wait for ever on a process that never answers', async () => {
    const { asked } = follow({ running: () => new Promise(() => {}) });

    await vi.advanceTimersByTimeAsync(3 * MINUTE);

    expect(asked.running).toBe(2);
  });

  test('are neither asked for nor told once T-Flow stops', async () => {
    const { follower, told, asked } = follow({ running: async () => planUsageAnswer() });
    follower.stop();

    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    expect(told).toEqual([]);
    expect(asked.running).toBe(1);
  });
});
