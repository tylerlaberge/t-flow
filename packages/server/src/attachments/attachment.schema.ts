import type { Attachment } from '@t-flow/contract';
import { z } from 'zod';

/** An attachment as the API shows it, and as a message's line of a transcript stores it. */
export const AttachmentSchema: z.ZodType<Attachment> = z.object({
  id: z.string(),
  name: z.string(),
  mediaType: z.string(),
  size: z.number(),
  by: z.enum(['you', 'agent']),
  stage: z.string().nullable(),
  cycle: z.number(),
  caption: z.string().nullable(),
  url: z.string(),
});
