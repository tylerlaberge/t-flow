import { z } from 'zod';
import { AskedCallSchema } from '../../session/entry.schema.js';

const Words = z.string().trim().min(1);

/** A tool call the puppet started, by the id it was given for it. */
const RunningCall = z.string().min(1);

/**
 * One thing a test has a puppet agent do: what Claude would do by itself. Posted to the puppet
 * control route as `{ "act": "say", "text": "..." }`.
 */
export const PuppetActSchema = z.discriminatedUnion('act', [
  z.object({ act: z.literal('say'), text: Words }),
  z.object({
    act: z.literal('think'),
    seconds: z.number().nonnegative(),
    text: z.string().optional(),
  }),
  z.object({
    act: z.literal('start-tool'),
    tool: Words,
    title: z.string(),
    /** The running subagent call this call is made inside. */
    parent: RunningCall.optional(),
  }),
  z.object({
    act: z.literal('finish-tool'),
    /** The call to finish, as `start-tool` named it. */
    entry: RunningCall,
    result: z.string().optional(),
    output: z.string().optional(),
    diff: z.string().optional(),
    failed: z.boolean().optional(),
  }),
  /** Have a call come to nothing, since whatever made it is over. */
  z.object({ act: z.literal('cut-off-tool'), entry: RunningCall }),
  z.object({
    act: z.literal('todos'),
    items: z.array(z.object({ text: z.string(), state: z.enum(['done', 'current', 'pending']) })),
  }),
  z.object({
    act: z.literal('hand-over'),
    title: Words,
    brief: z.string().optional(),
    summary: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url: z.string() })).optional(),
    /** Files of the worktree to attach, by path. */
    attachments: z.array(z.string()).optional(),
  }),
  z.object({ act: z.literal('name-work'), title: z.string() }),
  z.object({ act: z.literal('attach'), path: Words, caption: z.string().optional() }),
  z.object({
    act: z.literal('ask'),
    question: Words,
    options: z.array(z.string()).optional(),
    detail: z.string().optional(),
  }),
  z.object({
    act: z.literal('ask-permission'),
    tool: Words,
    title: z.string(),
    options: z.array(z.string()).optional(),
    /** The rest of the call, as the Claude runtime would tell it. */
    call: AskedCallSchema.optional(),
  }),
  z.object({ act: z.literal('run-with'), model: Words }),
  /** Really run a command, in a shell like the one Claude has. */
  z.object({ act: z.literal('shell'), command: Words }),
  z.object({ act: z.literal('stop') }),
  /** End its turn while a subagent goes on in the background. T-Flow is told nothing of that. */
  z.object({ act: z.literal('wait') }),
  /** Work again unasked, after a stop. */
  z.object({ act: z.literal('go-on') }),
  z.object({ act: z.literal('fail'), message: Words }),
  /** Find that its session is gone, and begin a new one with its work told from the start. */
  z.object({ act: z.literal('start-over') }),
  /** Be refused by Claude: a limit of the plan is reached. `null`: Claude does not say which. */
  z.object({
    act: z.literal('reach-limit'),
    limit: z.object({ which: z.enum(['5-hour', 'weekly']), resetsAt: z.iso.datetime() }).nullable(),
  }),
  z.object({
    act: z.literal('usage'),
    inputTokens: z.number().nonnegative(),
    outputTokens: z.number().nonnegative(),
    costUsd: z.number().nonnegative(),
  }),
  z.object({
    act: z.literal('context'),
    tokens: z.number().int().nonnegative(),
    window: z.number().int().positive(),
  }),
]);

export type PuppetAct = z.output<typeof PuppetActSchema>;
