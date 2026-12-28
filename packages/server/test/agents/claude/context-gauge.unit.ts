import type { ContextUsage } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { ContextGauge } from '../../../src/agents/claude/context-gauge.js';
import { Clock } from '../../../src/system/clock.js';

class SetClock extends Clock {
  at = 0;
  now(): Date {
    return new Date(this.at);
  }
}

/** A process whose context a test fills, and a gauge that reads it. */
function gauge() {
  const clock = new SetClock();
  const told: number[] = [];
  const process = {
    tokens: 20_000,
    isOver: false,
    async context(): Promise<ContextUsage> {
      if (this.isOver) throw new Error('the process has ended');
      return { tokens: this.tokens, window: 200_000 };
    },
  };
  const reads = new ContextGauge(clock, async ({ tokens }) => void told.push(tokens));
  return { clock, told, process, reads };
}

describe('how full an agent’s context is', () => {
  test('is told in the middle of a turn, and not more than every fifteen seconds', async () => {
    const { clock, told, process, reads } = gauge();

    await reads.moved(process);
    process.tokens = 21_000;
    clock.at = 14_000;
    await reads.moved(process);
    process.tokens = 22_000;
    clock.at = 15_000;
    await reads.moved(process);

    expect(told).toEqual([20_000, 22_000]);
  });

  test('is always told at the end of a turn', async () => {
    const { told, process, reads } = gauge();
    await reads.moved(process);
    process.tokens = 25_000;

    await reads.settled(process);

    expect(told).toEqual([20_000, 25_000]);
  });

  test('is told only when it has moved', async () => {
    const { told, process, reads } = gauge();

    await reads.settled(process);
    await reads.settled(process);

    expect(told).toEqual([20_000]);
  });

  test('stands as it was when the process has ended', async () => {
    const { told, process, reads } = gauge();
    await reads.settled(process);
    process.isOver = true;

    await reads.settled(process);

    expect(told).toEqual([20_000]);
  });
});
