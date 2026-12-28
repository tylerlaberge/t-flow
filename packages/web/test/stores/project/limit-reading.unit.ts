import { describe, expect, test } from 'vitest';
import { LimitReading } from '../../../src/stores/project/limit-reading';

const NOW = Date.parse('2026-12-27T12:00:00.000Z');
const HOUR = 3_600_000;

function levelOf(percent: number, resetsIn: number | null) {
  const resetsAt = resetsIn === null ? null : new Date(NOW + resetsIn).toISOString();
  return new LimitReading({ name: 'Weekly limit', label: 'week' }, { percent, resetsAt }, NOW)
    .level;
}

describe('a limit of the plan', () => {
  test('says when it resets in hours, and in days past the first', () => {
    expect(levelOf(10, 23 * HOUR).small).toBe('resets in 23h 00m');
    expect(levelOf(10, 24 * HOUR).small).toBe('resets in 1d 0h');
    expect(levelOf(10, 6.5 * 24 * HOUR).small).toBe('resets in 6d 12h');
  });

  test('says nothing of a reset that is not known, or that has passed', () => {
    expect(levelOf(0, null)).toMatchObject({ small: null, inWords: '0% used' });
    expect(levelOf(90, -HOUR)).toMatchObject({ small: null, inWords: '90% used, running low' });
  });

  test('is reached only at the whole of it', () => {
    expect(levelOf(99.6, HOUR)).toMatchObject({ reading: '99%', tone: 'low' });
    expect(levelOf(100, HOUR)).toMatchObject({
      reading: 'limit reached',
      tone: 'out',
      inWords: '100% used, limit reached, resets in 1h 00m',
    });
  });
});
