import type { Usage } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { UsageMeter } from '../../../src/agents/claude/usage-meter.js';

const usage = (inputTokens: number, outputTokens: number, costUsd: number): Usage => ({
  inputTokens,
  outputTokens,
  costUsd,
});
const NOTHING = usage(0, 0, 0);

/** A turn of one request that reads this many tokens, after which the process tells this count. */
function turn(meter: UsageMeter, read: number, count: Usage): Usage {
  meter.take({ at: 'request', request: `request-${read}`, inputTokens: read, outputTokens: 4 });
  return meter.take({ at: 'turn-end', count });
}

describe('what a new agent’s work has cost', () => {
  test('counts the tokens of each request while the turn runs, and its cost once the turn ends', () => {
    const meter = new UsageMeter(NOTHING, []);

    const during = meter.take({
      at: 'request',
      request: 'a',
      inputTokens: 30_000,
      outputTokens: 20,
    });
    const after = meter.take({ at: 'turn-end', count: usage(91_000, 370, 0.0071) });

    expect(during).toEqual(usage(30_000, 20, 0));
    expect(after).toEqual(usage(91_000, 370, 0.0071));
  });

  test('counts a request once, however often it is heard of', () => {
    const meter = new UsageMeter(NOTHING, []);

    meter.take({ at: 'request', request: 'a', inputTokens: 30_000, outputTokens: 4 });
    const again = meter.take({
      at: 'request',
      request: 'a',
      inputTokens: 30_000,
      outputTokens: 21,
    });

    expect(again).toEqual(usage(30_000, 21, 0));
  });

  test('goes on from turn to turn by the process’s own running count', () => {
    const meter = new UsageMeter(NOTHING, []);
    meter.take({ at: 'turn-end', count: usage(91_000, 370, 0.0071) });

    const second = meter.take({ at: 'turn-end', count: usage(153_000, 480, 0.0078) });

    expect(second).toEqual(usage(153_000, 480, 0.0078));
  });
});

describe('what the work has cost after its agent was picked up again', () => {
  // The process before began with the first count, and had come to the second.
  const began = usage(91_000, 370, 0.0071);
  const reached = usage(153_000, 480, 0.0078);
  const before = reached;

  test('adds only what is new, when the process before ended cleanly and its count was kept', () => {
    const meter = new UsageMeter(before, [began, reached]);

    const total = turn(meter, 32_000, usage(185_000, 484, 0.0083));

    expect(total.inputTokens).toBe(185_000);
    expect(total.outputTokens).toBe(484);
    expect(total.costUsd).toBeCloseTo(0.0083);
  });

  test('adds only what is new, when the process before was killed and the older count stands', () => {
    const meter = new UsageMeter(before, [began, reached]);

    const total = turn(meter, 32_000, usage(123_000, 374, 0.0076));

    expect(total.inputTokens).toBe(185_000);
    expect(total.outputTokens).toBe(484);
    expect(total.costUsd).toBeCloseTo(0.0083);
  });

  test('adds only what is new, when Claude Code kept nothing of the session and counts from nothing', () => {
    const meter = new UsageMeter(before, [began, reached]);

    const total = turn(meter, 32_000, usage(32_000, 4, 0.0005));

    expect(total.inputTokens).toBe(185_000);
    expect(total.outputTokens).toBe(484);
    expect(total.costUsd).toBeCloseTo(0.0083);
  });

  test('tells a long first turn on an older count from a short one on the newer', () => {
    const meter = new UsageMeter(before, [began, reached]);

    // The count is past the newer one, yet the turn read 70 000 tokens: it began with the older.
    const total = turn(meter, 70_000, usage(161_000, 374, 0.0082));

    expect(total.inputTokens).toBe(153_000 + 70_000);
  });
});

describe('the counts Claude Code may keep of a session when its process is gone', () => {
  test('are none but nothing, for a new agent that has ended no turn', () => {
    expect(new UsageMeter(NOTHING, []).mayBeKept).toEqual([]);
  });

  test('are the count the process began with, and the one it has come to', () => {
    const began = usage(91_000, 370, 0.0071);
    const meter = new UsageMeter(began, [began]);

    turn(meter, 32_000, usage(123_000, 374, 0.0076));

    expect(meter.mayBeKept).toEqual([began, usage(123_000, 374, 0.0076)]);
  });

  test('hold the tokens of a turn that has not ended, which a clean end saves, without its cost', () => {
    const meter = new UsageMeter(NOTHING, []);
    turn(meter, 91_000, usage(91_000, 370, 0.0071));

    meter.take({ at: 'request', request: 'unfinished', inputTokens: 30_000, outputTokens: 10 });

    expect(meter.mayBeKept).toEqual([NOTHING, usage(121_000, 380, 0.0071)]);
  });

  test('let the next process count a turn that was cut off once: its tokens then, its cost now', () => {
    const first = new UsageMeter(NOTHING, []);
    turn(first, 91_000, usage(91_000, 370, 0.0071));
    const stoppedAt = first.take({
      at: 'request',
      request: 'unfinished',
      inputTokens: 30_000,
      outputTokens: 10,
    });

    // The process ends cleanly in that turn, and saves a count with the turn's cost in it.
    const next = new UsageMeter(stoppedAt, first.mayBeKept);
    const total = turn(next, 32_000, usage(153_000, 384, 0.0079));

    expect(total.inputTokens).toBe(153_000);
    expect(total.outputTokens).toBe(384);
    expect(total.costUsd).toBeCloseTo(0.0079);
  });
});
