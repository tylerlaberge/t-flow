import type { Flow } from '@t-flow/contract';
import { z } from 'zod';

/**
 * A flow as it is stored with the work that follows it. One that an earlier T-Flow stored may hold the
 * repositories it was for, which are left out: a flow is for every one.
 */
export const FlowSchema: z.ZodType<Flow> = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  default: z.boolean(),
  // Work added before flows named their input has none stored: every flow took words then.
  input: z.enum(['link', 'description']).default('description'),
  // Nor does work added before a flow could name a model: it named none.
  model: z.string().nullable().default(null),
  stages: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      steps: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          by: z.enum(['agent', 'human']),
          guidance: z.string(),
          changesReturnTo: z.string().nullable(),
        }),
      ),
    }),
  ),
});
