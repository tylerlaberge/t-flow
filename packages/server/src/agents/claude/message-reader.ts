import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import type { Usage } from '@t-flow/contract';
import { z } from 'zod';
import type { Clock } from '../../system/clock.js';
import type { ReachedLimit } from '../agent-runtime.js';
import type { AgentReport, Reading } from './agent-report.js';
import { type FailureWords, saysThereIsNoSession } from './failure-words.js';
import { TFlowTools } from './t-flow-tools.js';
import { TodoBoard } from './todo-board.js';
import type { ToolLines } from './tool-lines.js';

type Of<Type extends SDKMessage['type']> = Extract<SDKMessage, { type: Type }>;
/** What Claude Code tells of itself, by its subtype. */
type Told<Subtype extends string> = Extract<Of<'system'>, { subtype: Subtype }>;

// The parts of Claude Code's messages that are read here. Anything else in them is left alone.
const TextBlock = z.object({ type: z.literal('text'), text: z.string() });
const ThinkingBlock = z.object({ type: z.literal('thinking'), thinking: z.string() });
const ToolUseBlock = z.object({
  type: z.literal('tool_use'),
  id: z.string(),
  name: z.string(),
  input: z.unknown(),
});
const ToolResultBlock = z.object({
  type: z.literal('tool_result'),
  tool_use_id: z.string(),
  is_error: z.boolean().nullish(),
  content: z.union([z.string(), z.array(z.object({ text: z.string().optional() }))]).nullish(),
});
const RequestUsage = z.object({
  input_tokens: z.number(),
  output_tokens: z.number(),
  cache_creation_input_tokens: z.number().nullish(),
  cache_read_input_tokens: z.number().nullish(),
});

const TodoWriteInput = z.object({
  todos: z.array(
    z.object({ content: z.string(), status: z.enum(['pending', 'in_progress', 'completed']) }),
  ),
});
const TaskCreateInput = z.object({ subject: z.string() });
const TaskCreated = z.object({ task: z.object({ id: z.string() }) });
const TaskUpdateInput = z.object({
  taskId: z.string(),
  subject: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed', 'deleted']).optional(),
});

/** A tool call that is open: made, and not yet answered. */
interface OpenCall {
  tool: string;
  /** The call that started the subagent which made this one. `null`: the agent itself made it. */
  parent: string | null;
  input: unknown;
  /** False for a call the session shows in another way, or not at all. */
  shown: boolean;
}

/** The tools whose calls are not lines of a session: T-Flow shows what they do in its own way. */
const NOT_SHOWN = new Set([
  'AskUserQuestion',
  'TodoWrite',
  'TaskCreate',
  'TaskUpdate',
  'TaskGet',
  'TaskList',
]);

/**
 * Reads what Claude Code tells of an agent, a message at a time, into reports in T-Flow's own
 * words. It keeps only what it needs to tell one message from the next: the tool calls that are
 * open, how much runs in the background, the todo list, when the model began to think, and what went
 * wrong in the turn that runs. Messages it does not know are passed over: Claude Code adds new ones as
 * it grows.
 */
export class MessageReader {
  /** In the order in which they were made, so that a subagent's calls come after the one that started it. */
  private readonly open = new Map<string, OpenCall>();
  private runsBehind = 0;
  private readonly todos = new TodoBoard();
  /** When the message before this one was read: the model has been at its next one since. */
  private lastHeardAt: number | null = null;
  private wentWrong: string | null = null;
  /** The limit of the plan that ended the turn that runs, if one did. */
  private reached: ReachedLimit | null = null;
  /** The limit Claude Code last said it is refused for. It says so just before or after the refusal. */
  private refusedFor: ReachedLimit | null = null;

  constructor(
    private readonly tools: ToolLines,
    private readonly failures: FailureWords,
    private readonly clock: Clock,
  ) {}

  read(message: SDKMessage): Reading {
    const reading = this.readingOf(message);
    // Marks of progress while the model thinks are not what it thought after.
    const progress = message.type === 'system' && message.subtype === 'thinking_tokens';
    if (!progress) this.lastHeardAt = this.clock.now().getTime();
    return reading;
  }

  private readingOf(message: SDKMessage): Reading {
    switch (message.type) {
      case 'assistant':
        return this.assistant(message);
      case 'user':
        return { reports: this.toolResults(message), calls: [] };
      case 'result':
        return { reports: this.turnEnd(message), calls: [] };
      case 'system':
        return { reports: this.system(message), calls: [] };
      case 'rate_limit_event':
        this.refusedFor = this.refusal(message.rate_limit_info);
        return { reports: [], calls: [] };
      default:
        return { reports: [], calls: [] };
    }
  }

  /** What the model wrote: prose, thinking and tool calls, with what the request cost so far. */
  private assistant(message: Of<'assistant'>): Reading {
    const blocks: unknown[] = message.message.content;
    if (message.error) {
      const said = blocks.map((block) => TextBlock.safeParse(block).data?.text ?? '').join(' ');
      this.wentWrong = this.failures.ofApi(message.error, said);
      if (message.error === 'rate_limit') this.reached = { which: null, resetsAt: null };
      return { reports: [], calls: [] };
    }
    const reports: AgentReport[] = [];
    const calls: string[] = [];
    for (const block of blocks) {
      const text = TextBlock.safeParse(block).data;
      if (text?.text.trim()) reports.push({ kind: 'said', text: text.text });
      const thinking = ThinkingBlock.safeParse(block).data;
      if (thinking) reports.push(this.thought(thinking.thinking));
      const call = ToolUseBlock.safeParse(block).data;
      if (!call) continue;
      calls.push(call.id);
      reports.push(...this.called(call, message.parent_tool_use_id));
    }
    const usage = RequestUsage.safeParse(message.message.usage).data;
    if (usage) {
      const read = (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
      reports.push({
        kind: 'spent',
        reading: {
          at: 'request',
          request: message.message.id,
          inputTokens: usage.input_tokens + read,
          outputTokens: usage.output_tokens,
        },
      });
    }
    return { reports, calls };
  }

  /** How long the model thought is the time since the message before its thought. */
  private thought(text: string): AgentReport {
    const now = this.clock.now().getTime();
    const seconds = Math.max(0, Math.round((now - (this.lastHeardAt ?? now)) / 1000));
    return { kind: 'thought', seconds, text: text.trim() || null };
  }

  private called(call: z.output<typeof ToolUseBlock>, parent: string | null): AgentReport[] {
    const shown = !NOT_SHOWN.has(call.name) && !TFlowTools.owns(call.name);
    this.open.set(call.id, { tool: call.name, parent, input: call.input, shown });
    if (shown) {
      const tool = this.tools.nameOf(call.name);
      const title = this.tools.titleOf(call.name, call.input);
      return [{ kind: 'tool-started', call: { call: call.id, tool, title, parent } }];
    }
    if (call.name === 'TodoWrite') {
      const written = TodoWriteInput.safeParse(call.input).data;
      return written ? [{ kind: 'planned', todos: this.todos.rewrite(written.todos) }] : [];
    }
    if (call.name === 'TaskUpdate') {
      const change = TaskUpdateInput.safeParse(call.input).data;
      return change ? [{ kind: 'planned', todos: this.todos.change(change.taskId, change) }] : [];
    }
    return [];
  }

  /** What came back of the tool calls: each closes the call it answers. */
  private toolResults(message: Of<'user'>): AgentReport[] {
    const content: unknown = message.message.content;
    if (!Array.isArray(content)) return [];
    return content.flatMap((block: unknown): AgentReport[] => {
      const result = ToolResultBlock.safeParse(block).data;
      const call = result && this.open.get(result.tool_use_id);
      if (!result || !call) return [];
      this.open.delete(result.tool_use_id);
      if (!call.shown) return this.taskAdded(call, message.tool_use_result);
      const text =
        typeof result.content === 'string'
          ? result.content
          : (result.content ?? []).map((part) => part.text ?? '').join('\n');
      const outcome = this.tools.outcomeOf(call.tool, {
        failed: result.is_error === true,
        text,
        detail: message.tool_use_result,
      });
      return [{ kind: 'tool-finished', call: { call: result.tool_use_id, ...outcome } }];
    });
  }

  /**
   * The turn is over, and with it every call of the agent's own: no result of those can come any more. The
   * calls of a subagent in the background go on, while anything runs there.
   */
  private endOfOwnCalls(): AgentReport[] {
    const nothingRuns = this.runsBehind === 0;
    return this.cutOff((call) => call.parent === null || (nothingRuns && this.isBehind(call)));
  }

  /** Whether a subagent made this call that its agent does not wait for: the call that started it has ended. */
  private isBehind({ parent }: OpenCall): boolean {
    return parent !== null && !this.open.has(parent);
  }

  /** Closes the open calls that are over without a result, and all that was made inside of them. */
  private cutOff(isOver: (call: OpenCall) => boolean): AgentReport[] {
    const over = new Map<string, OpenCall>();
    for (const [id, call] of this.open) {
      if (isOver(call) || (call.parent !== null && over.has(call.parent))) over.set(id, call);
    }
    for (const id of over.keys()) this.open.delete(id);
    return [...over].flatMap(([call, { shown }]) =>
      shown ? [{ kind: 'tool-cut-off', call } as const] : [],
    );
  }

  /** A task the agent created has its id only once the tool answers: then it is on the list. */
  private taskAdded(call: OpenCall, detail: unknown): AgentReport[] {
    if (call.tool !== 'TaskCreate') return [];
    const asked = TaskCreateInput.safeParse(call.input).data;
    const created = TaskCreated.safeParse(detail).data;
    if (!asked || !created) return [];
    return [{ kind: 'planned', todos: this.todos.add(created.task.id, asked.subject) }];
  }

  /**
   * A turn ended: what the process has spent in all, how the turn went, then the calls that were cut off
   * with it. In that order, since T-Flow gives the agent what waited for such a call as soon as it hears of
   * it, and a failure has to be known by then.
   */
  private turnEnd(message: Of<'result'>): AgentReport[] {
    if ('errors' in message && message.errors.some(saysThereIsNoSession)) {
      return [{ kind: 'has-no-session' }];
    }
    const failure = this.failureOf(message);
    const limit = this.reached === null ? null : (this.refusedFor ?? this.reached);
    this.wentWrong = null;
    this.reached = null;
    return [
      { kind: 'spent', reading: { at: 'turn-end', count: this.countOf(message) } },
      {
        kind: 'turn-ended',
        answered: message.user_message_uuids ?? [],
        failure,
        ...(limit && { limit }),
      },
      ...this.endOfOwnCalls(),
    ];
  }

  /** Which limit Claude Code says is reached, and when it resets. `null`: none is. */
  private refusal(told: Of<'rate_limit_event'>['rate_limit_info']): ReachedLimit | null {
    if (told.status !== 'rejected') return null;
    return {
      which: this.limitNamed(told.rateLimitType),
      resetsAt: told.resetsAt === undefined ? null : new Date(told.resetsAt * 1000).toISOString(),
    };
  }

  /** The weekly limits of single models are weekly limits. What is bought on top is neither. */
  private limitNamed(type: string | undefined): ReachedLimit['which'] {
    if (type === 'five_hour') return '5-hour';
    return type?.startsWith('seven_day') ? 'weekly' : null;
  }

  private failureOf(message: Of<'result'>): string | null {
    if (this.wentWrong !== null) return this.wentWrong;
    if (!message.is_error) return null;
    switch (message.subtype) {
      case 'success':
        return message.result.trim() || 'The agent’s turn ended with an error.';
      case 'error_max_turns':
        return 'The agent reached the most turns it may take in one go. Retry to let it go on.';
      case 'error_max_budget_usd':
        return 'The agent reached the most it may spend in one go. Retry to let it go on.';
      case 'error_during_execution':
      case 'error_max_structured_output_retries':
        return `The agent’s turn was cut off (${message.terminal_reason ?? message.subtype}).`;
      default: {
        const unknown: never = message;
        return unknown;
      }
    }
  }

  /** The process's count, every model it called added up. What the model read counts as input. */
  private countOf(message: Of<'result'>): Usage {
    const count: Usage = { inputTokens: 0, outputTokens: 0, costUsd: message.total_cost_usd };
    for (const model of Object.values(message.modelUsage)) {
      count.inputTokens +=
        model.inputTokens + model.cacheReadInputTokens + model.cacheCreationInputTokens;
      count.outputTokens += model.outputTokens;
    }
    return count;
  }

  /**
   * What runs in the background has changed. An ambient task is Claude Code's own, and no reason for the
   * agent to wait. Once nothing runs there, no subagent is left that could end a call it had made.
   */
  private behind({ tasks }: Told<'background_tasks_changed'>): AgentReport[] {
    this.runsBehind = tasks.filter((task) => !task.ambient).length;
    const lost = this.runsBehind === 0 ? this.cutOff((call) => this.isBehind(call)) : [];
    return [...lost, { kind: 'runs-behind', count: this.runsBehind }];
  }

  private system(message: Of<'system'>): AgentReport[] {
    switch (message.subtype) {
      case 'init':
        return [{ kind: 'started', model: message.model }];
      case 'background_tasks_changed':
        return this.behind(message);
      case 'model_refusal_fallback':
        // A fallback that is local answers for a subagent alone: the agent's own model stays.
        return message.scope === 'local'
          ? []
          : [{ kind: 'changed-model', model: message.fallback_model }];
      case 'model_refusal_no_fallback':
        this.wentWrong = this.failures.ofRefusal(message.api_refusal_explanation ?? null);
        return [];
      default:
        return [];
    }
  }
}
