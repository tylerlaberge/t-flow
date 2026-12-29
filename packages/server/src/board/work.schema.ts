import type { SentBack, WorkLink, WorkSource, WorkState } from '@t-flow/contract';
import { z } from 'zod';
import { WEB_ADDRESS } from '../links/given-link.js';
import { QuestionSchema } from '../session/entry.schema.js';
import type { OpenQuestion, StepTime } from '../work/work-record.js';

// The parts of a piece of work that are stored as JSON, as they are read back.

export const WorkStateSchema: z.ZodType<WorkState> = z.enum([
  'queued',
  'working',
  'waiting',
  'asking',
  'paused',
  'interrupted',
  'failed',
  'done',
]);

/**
 * The app draws it as a link to follow, and an agent is told it as the human's: so it is one word that
 * leads to a web page, or it is not read at all.
 */
const WebAddress = z.string().regex(WEB_ADDRESS);

export const WorkSourceSchema: z.ZodType<WorkSource> = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('described') }),
  z.object({ kind: z.literal('link'), url: WebAddress }),
]);

export const WorkLinkSchema: z.ZodType<WorkLink> = z.object({
  url: WebAddress,
  kind: z.enum(['ticket', 'change', 'page']),
  site: z.enum(['github', 'gitlab', 'jira']).nullable(),
  name: z.string(),
});

export const SentBackSchema: z.ZodType<SentBack> = z.object({
  from: z.string(),
  to: z.string(),
  inCycle: z.number(),
});

export const OpenQuestionSchema: z.ZodType<OpenQuestion> = z.intersection(
  QuestionSchema,
  z.object({
    reference: z.string().optional(),
    entry: z.string().nullable(),
    answer: z.union([z.object({ option: z.string() }), z.object({ text: z.string() })]).optional(),
  }),
);

export const StepTimesSchema: z.ZodType<(StepTime | null)[]> = z.array(
  z.object({ startedAt: z.string(), endedAt: z.string().nullable() }).nullable(),
);
