import type { AskedCall, Entry, Excerpt, Question } from '@t-flow/contract';
import { z } from 'zod';
import { AttachmentSchema } from '../attachments/attachment.schema.js';

/** What each line of a transcript carries of where it was written: every field but its own kind's. */
type StampOf<Line> = Line extends unknown
  ? Omit<Line, 'id' | 'seq' | 'at' | 'cycle' | 'stage' | 'step'>
  : never;

/** What a line of a transcript says, apart from where and when it was written. */
export type EntryBody = StampOf<Entry>;

/** A line that is written but not yet numbered: the repository gives it its place. */
export type UnnumberedEntry = Entry extends infer Line
  ? Line extends unknown
    ? Omit<Line, 'seq'>
    : never
  : never;

const ExcerptSchema: z.ZodType<Excerpt> = z.object({ text: z.string(), more: z.number() });

export const AskedCallSchema: z.ZodType<AskedCall> = z.object({
  removes: ExcerptSchema.nullable(),
  adds: ExcerptSchema.nullable(),
  rest: z.string().nullable(),
  reason: z.string().nullable(),
  blockedPath: z.string().nullable(),
});

export const QuestionSchema: z.ZodType<Question> = z.object({
  id: z.string(),
  kind: z.enum(['question', 'permission', 'reply']),
  question: z.string(),
  detail: z.string().nullable(),
  options: z.array(z.object({ label: z.string(), description: z.string().nullable() })),
  // A question that was kept before permissions told the rest of their call has none.
  call: AskedCallSchema.optional(),
});

/** The body of a line as it is stored, told apart by its kind. */
export const EntryBodySchema: z.ZodType<EntryBody> = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('instruction'), text: z.string() }),
  z.object({
    kind: z.literal('message'),
    text: z.string(),
    attachments: z.array(AttachmentSchema),
  }),
  z.object({ kind: z.literal('text'), text: z.string() }),
  z.object({ kind: z.literal('thinking'), seconds: z.number(), text: z.string().nullable() }),
  z.object({
    kind: z.literal('tool'),
    tool: z.string(),
    title: z.string(),
    state: z.enum(['running', 'done', 'failed', 'interrupted']),
    result: z.string().nullable(),
    output: z.string().nullable(),
    diff: z.string().nullable(),
    parent: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('todos'),
    items: z.array(z.object({ text: z.string(), state: z.enum(['done', 'current', 'pending']) })),
  }),
  z.object({ kind: z.literal('handoff'), handoff: z.string(), title: z.string() }),
  z.object({
    kind: z.literal('question'),
    question: QuestionSchema,
    answer: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('marker'),
    marker: z.enum([
      'added',
      'step-started',
      'approved',
      'changes-requested',
      'paused',
      'resumed',
      'interrupted',
      'server-restarted',
      'limit-reached',
      'limit-reset',
      'failed',
      'retried',
      'done',
    ]),
    note: z.string().nullable(),
  }),
]);
