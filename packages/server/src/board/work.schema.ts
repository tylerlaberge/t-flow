import type { PullRequest, SentBack, WorkSource, WorkState } from '@t-flow/contract';
import { z } from 'zod';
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

export const WorkSourceSchema: z.ZodType<WorkSource> = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('described') }),
  z.object({
    kind: z.literal('issue'),
    repository: z.string(),
    number: z.number(),
    url: z.string(),
  }),
]);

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

export const PullRequestSchema: z.ZodType<PullRequest> = z.object({
  number: z.number(),
  url: z.string(),
  state: z.enum(['draft', 'open', 'merged', 'closed']),
});
