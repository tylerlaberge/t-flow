import type { LimitUsage, PlanUsage } from '@t-flow/contract';
import { z } from 'zod';

const Limit = z
  .object({
    utilization: z.number().nullable(),
    resets_at: z.iso.datetime({ offset: true }).nullable(),
  })
  .nullish();

/** The part T-Flow shows of what Claude Code answers. */
const Answer = z.object({
  rate_limits_available: z.literal(true),
  rate_limits: z.object({ five_hour: Limit, seven_day: Limit }),
});

/**
 * Reads how much of the plan's limits is used from what Claude Code answers. Its makers say the
 * shape of that answer may change without notice: one that is not understood tells of no limits.
 */
export class PlanLimits {
  /** `null`: the account has no plan with limits, or the answer is not understood. */
  read(answer: unknown): PlanUsage | null {
    const understood = Answer.safeParse(answer);
    if (!understood.success) return null;
    const { five_hour, seven_day } = understood.data.rate_limits;
    return { fiveHour: this.limit(five_hour), week: this.limit(seven_day) };
  }

  private limit(limit: z.output<typeof Limit>): LimitUsage | null {
    if (!limit || limit.utilization === null) return null;
    const { utilization, resets_at } = limit;
    return {
      percent: Math.min(100, Math.max(0, utilization)),
      resetsAt: resets_at === null ? null : new Date(resets_at).toISOString(),
    };
  }
}
