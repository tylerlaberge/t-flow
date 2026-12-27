import type { Flow } from '@t-flow/contract';
import { z } from 'zod';

/** A flow as it is stored with the work that follows it. */
export const FlowSchema: z.ZodType<Flow> = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  default: z.boolean(),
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
