import type { LimitUsage } from '@t-flow/contract';
import { z } from 'zod';

const Limit: z.ZodType<LimitUsage | null> = z
  .object({ percent: z.number().min(0).max(100), resetsAt: z.iso.datetime().nullable() })
  .nullable();

/** What a test has Claude say of the plan's limits. `null`: there is no plan. */
export const PuppetPlanSchema = z.object({
  usage: z.object({ fiveHour: Limit, week: Limit }).nullable(),
});
