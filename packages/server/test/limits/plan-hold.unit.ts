import { describe, expect, test } from 'vitest';
import { PlanHold } from '../../src/limits/plan-hold.js';

const NOW = new Date('2026-12-28T04:25:00.000Z');
const RESET = '2026-12-28T05:40:00.000Z';

describe('how long a reached limit holds the agents up', () => {
  test('until it resets', () => {
    expect(PlanHold.from({ which: '5-hour', resetsAt: RESET }, NOW).until).toBe(RESET);
  });

  test('for fifteen minutes when nobody can say when it resets', () => {
    expect(PlanHold.from({ which: null, resetsAt: null }, NOW).until).toBe(
      '2026-12-28T04:40:00.000Z',
    );
  });

  test('for one more minute when it should have reset already, as when two clocks differ', () => {
    const justNow = '2026-12-28T04:24:59.000Z';

    expect(PlanHold.from({ which: '5-hour', resetsAt: justNow }, NOW).until).toBe(
      '2026-12-28T04:26:00.000Z',
    );
  });

  test('is over at that very moment, and not before', () => {
    const hold = PlanHold.from({ which: '5-hour', resetsAt: RESET }, NOW);

    expect(hold.isOver(new Date('2026-12-28T05:39:59.999Z'))).toBe(false);
    expect(hold.isOver(new Date(RESET))).toBe(true);
  });
});

describe('when another agent is refused too', () => {
  const known = PlanHold.from({ which: '5-hour', resetsAt: RESET }, NOW);

  test('what it was told last counts: the weekly limit, say', () => {
    const weekly = PlanHold.from({ which: 'weekly', resetsAt: '2026-12-29T18:00:00.000Z' }, NOW);

    expect(known.followedBy(weekly, NOW)).toBe(weekly);
  });

  test('but one that was told nothing does not undo what is known', () => {
    const unsure = PlanHold.from({ which: null, resetsAt: null }, NOW);

    expect(known.followedBy(unsure, NOW)).toBe(known);
    expect(known.followedBy(unsure, new Date(RESET))).toBe(unsure);
  });
});
