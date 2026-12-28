import { describe, expect, test } from 'vitest';
import { PlanLimits } from '../../../src/agents/claude/plan-limits.js';
import { planUsageAnswer } from './recorded-messages.js';

// Claude Code answers how much of the plan's limits is used, in a shape its makers say may change
// without notice. T-Flow takes the two limits it shows, and would rather show none than fail.

const limits = new PlanLimits();
const answer = planUsageAnswer();

describe('the limits Claude Code tells of', () => {
  test('are the five hours and the week, each with how much is used and when it resets', () => {
    expect(limits.read(answer)).toEqual({
      fiveHour: { percent: 28, resetsAt: '2026-12-28T05:40:00.000Z' },
      week: { percent: 40, resetsAt: '2026-12-29T18:00:00.000Z' },
    });
  });

  test('are none when the account has no plan, as with an API key', () => {
    expect(limits.read({ ...answer, rate_limits_available: false, rate_limits: null })).toBeNull();
  });

  test('leave out one that the account does not have', () => {
    const { seven_day } = answer.rate_limits;

    expect(limits.read({ ...answer, rate_limits: { five_hour: null, seven_day } })).toEqual({
      fiveHour: null,
      week: { percent: 40, resetsAt: '2026-12-29T18:00:00.000Z' },
    });
  });

  test('leave out one whose use is not known', () => {
    const { seven_day } = answer.rate_limits;
    const five_hour = { utilization: null, resets_at: null };

    expect(limits.read({ ...answer, rate_limits: { five_hour, seven_day } })?.fiveHour).toBeNull();
  });

  test('may have no time to reset, before anything is used', () => {
    const { seven_day } = answer.rate_limits;
    const five_hour = { utilization: 0, resets_at: null };

    expect(limits.read({ ...answer, rate_limits: { five_hour, seven_day } })?.fiveHour).toEqual({
      percent: 0,
      resetsAt: null,
    });
  });

  test.each([
    ['nothing at all', undefined],
    ['a limit that is not a number', { rate_limits: { five_hour: { utilization: 'most' } } }],
    ['another shape altogether', { limits: [{ kind: 'session', percent: 28 }] }],
  ])('are none when Claude Code answers with %s', (_what, answered) => {
    expect(limits.read(answered)).toBeNull();
  });
});
