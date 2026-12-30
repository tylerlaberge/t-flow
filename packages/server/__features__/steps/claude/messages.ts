import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import type { Usage } from '@t-flow/contract';

// What Claude Code sends of an agent, message by message, as far as T-Flow reads it. The recorded messages in
// `fakes/recorded` have all that is in a real one.

/** Claude Code sends JSON, which nothing but T-Flow's own reading of it checks. */
export const asSent = (message: object): SDKMessage => JSON.parse(JSON.stringify(message));

/** What the model read and wrote for one request. */
export interface Tokens {
  read: number;
  written: number;
}

export const turnBegins = (model: string) => asSent({ type: 'system', subtype: 'init', model });

/** One answer of the model's: text, a thought, or a call of a tool. */
export function answers(block: object, unusual: { id?: string; tokens?: Tokens } = {}): SDKMessage {
  const { id = 'message-1', tokens } = unusual;
  const usage = tokens && { input_tokens: tokens.read, output_tokens: tokens.written };
  const message = { id, role: 'assistant', content: [block], usage };
  return asSent({ type: 'assistant', parent_tool_use_id: null, message });
}

/** `request`: the id of the request that this answers. What is told twice of one has the same id. */
export const says = (text: string, tokens?: Tokens, request?: string) =>
  answers({ type: 'text', text }, { ...(tokens && { tokens }), ...(request && { id: request }) });

export const thinks = (thinking: string) => answers({ type: 'thinking', thinking });

export const calls = (id: string, name: string, input: unknown) =>
  answers({ type: 'tool_use', id, name, input });

/** The same call, made by the subagent that the call `inside` started. */
export const callsInside = (inside: string, id: string, name: string, input: unknown) =>
  asSent({
    type: 'assistant',
    parent_tool_use_id: inside,
    message: {
      id: `message-${id}`,
      role: 'assistant',
      content: [{ type: 'tool_use', id, name, input }],
    },
  });

/** What came back of a call. `detail`: the tool's own account. `inside`: the call that started the subagent. */
export const comesBack = (id: string, text: string, detail: object, inside: string | null = null) =>
  asSent({
    type: 'user',
    parent_tool_use_id: inside,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text }] },
    tool_use_result: detail,
  });

/** An error in the place of an answer, by Claude Code's own name for it, with what it prints of it. */
export const cannotAnswer = (error: string, printed: string) =>
  asSent({
    type: 'assistant',
    parent_tool_use_id: null,
    error,
    message: { content: [{ type: 'text', text: printed }] },
  });

/** The end of a turn, which names the messages it read, and what its process has spent in all. */
export function turnEnds(read: readonly string[], unusual: { count?: Usage; error?: string } = {}) {
  const { count = { inputTokens: 0, outputTokens: 0, costUsd: 0 }, error } = unusual;
  const { inputTokens, outputTokens, costUsd } = count;
  const spent = { inputTokens, outputTokens, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 };
  return asSent({
    type: 'result',
    subtype: 'success',
    is_error: error !== undefined,
    result: error ?? 'Done.',
    total_cost_usd: costUsd,
    modelUsage: { 'claude-opus-5-6': spent },
    user_message_uuids: read,
  });
}

/** The end of a turn that did nothing, since there is no such session. */
export const hasNoSession = (said: string) =>
  asSent({ type: 'result', subtype: 'error_during_execution', errors: [said] });

/** All that runs in the background now. What is `ambient` is Claude Code's own. */
export const runsBehind = (tasks: { command: string; ambient?: boolean }[]) =>
  asSent({
    type: 'system',
    subtype: 'background_tasks_changed',
    tasks: tasks.map(({ command, ambient }, nth) => ({
      task_id: `task-${nth}`,
      task_type: 'local_bash',
      description: command,
      ambient,
    })),
  });

/** How far a limit of the plan is used: `rejected` when it is reached. `resets`: when, in seconds. */
export const tellsOfLimit = (status: string, rateLimitType: string, resetsAt: number) =>
  asSent({ type: 'rate_limit_event', rate_limit_info: { status, rateLimitType, resetsAt } });

/** It goes over to another model by itself: for the whole session, or for a subagent alone. */
export const fallsBack = (to: string, scope: 'session' | 'local') =>
  asSent({
    type: 'system',
    subtype: 'model_refusal_fallback',
    trigger: 'refusal',
    direction: 'retry',
    scope,
    original_model: 'claude-opus-5-6',
    fallback_model: to,
    content: `Switched to ${to}.`,
  });
