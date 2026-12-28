import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import { describe, expect, test } from 'vitest';
import type { AgentReport } from '../../../src/agents/claude/agent-report.js';
import { FailureWords } from '../../../src/agents/claude/failure-words.js';
import { MessageReader } from '../../../src/agents/claude/message-reader.js';
import { ToolLines } from '../../../src/agents/claude/tool-lines.js';
import { TickingClock } from '../../fakes/ticking-clock.js';
import { handOverTurn, recorded } from './recorded-messages.js';

const newReader = (worktree = '/worktrees/tf-rate-limit') =>
  new MessageReader(new ToolLines(worktree), new FailureWords(), new TickingClock());

/** Everything a reader reports of these messages, in order. */
function reportsOf(messages: SDKMessage[], reader = newReader()): AgentReport[] {
  return messages.flatMap((message) => reader.read(message).reports);
}

function only<Kind extends AgentReport['kind']>(reports: AgentReport[], kind: Kind) {
  return reports.filter(
    (report): report is Extract<AgentReport, { kind: Kind }> => report.kind === kind,
  );
}

describe('a whole turn of a real agent', () => {
  const turn = handOverTurn();
  const reports = reportsOf(turn, newReader('/worktrees/tf-write-a-greeting'));

  test('is told in the order it happened', () => {
    const told = reports.map((report) => report.kind).filter((kind) => kind !== 'spent');

    expect(told).toEqual([
      'started',
      'tool-started',
      'tool-finished',
      'thought',
      'said',
      'turn-ended',
    ]);
  });

  test('says which plugins Claude Code loaded, and which model it runs with', () => {
    expect(only(reports, 'started')).toEqual([
      { kind: 'started', plugins: ['t-flow'], model: 'claude-haiku-5-5' },
    ]);
  });

  test('shows a command by what was run, and how it ended', () => {
    const [started] = only(reports, 'tool-started');
    const [finished] = only(reports, 'tool-finished');

    expect(started?.call).toMatchObject({
      tool: 'Bash',
      title: "printf 'hello' > hello.txt && cat hello.txt",
      parent: null,
    });
    expect(finished?.call).toMatchObject({
      call: started?.call.call,
      result: 'exit 0',
      output: 'hello',
      failed: false,
    });
  });

  test('keeps the model’s thinking, with how long it took', () => {
    const [thought] = only(reports, 'thought');

    expect(thought?.text).toContain('the next step is the handover');
    expect(thought?.seconds).toBeGreaterThan(0);
  });

  test('does not show T-Flow’s own tool as a tool call, but says the call was made', () => {
    const calls = turn.flatMap((message) => newReader().read(message).calls);
    const shown = only(reports, 'tool-started').map((report) => report.call.tool);

    expect(calls).toHaveLength(2);
    expect(shown).toEqual(['Bash']);
  });

  test('ends with what the process has spent in all, every token the model read counted', () => {
    const count = only(reports, 'spent').at(-1)?.reading;

    expect(count).toEqual({
      at: 'turn-end',
      count: {
        inputTokens: 1248 + 59085 + 30901,
        outputTokens: 372,
        costUsd: 0.007081850000000001,
      },
    });
    expect(only(reports, 'turn-ended')).toEqual([
      { kind: 'turn-ended', answered: [], failure: null },
    ]);
  });

  test('counts each request to the model as it is heard of, before the turn ends', () => {
    const first = only(reports, 'spent')[0]?.reading;

    expect(first).toMatchObject({ at: 'request', inputTokens: 2 + 28414, outputTokens: 21 });
  });
});

describe('what a tool call tells', () => {
  test('an edit carries its diff, and counts the lines it added and took away', () => {
    const [started, finished] = [
      only(reportsOf(recorded('edit')), 'tool-started')[0],
      only(reportsOf(recorded('edit')), 'tool-finished')[0],
    ];

    expect(started?.call).toMatchObject({ tool: 'Edit', title: 'src/dlq/dlq.repository.ts' });
    expect(finished?.call.result).toBe('+2 −1');
    expect(finished?.call.diff).toBe(
      [
        '@@ -54,3 +54,4 @@',
        '   async list(filter: DlqFilter = {}) {',
        '-    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);',
        '+    if (!filter.endpointId) return this.db.query(LIST_ALL, []);',
        '+    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);',
        '   }',
      ].join('\n'),
    );
  });

  test('a command that fails says so, with its exit code', () => {
    const [finished] = only(reportsOf(recorded('failedCommand')), 'tool-finished');

    expect(finished?.call).toMatchObject({ result: 'exit 1', failed: true });
    expect(finished?.call.output).toContain('FAIL  src/dlq/dlq.repository.test.ts > list');
  });

  test('a call made inside a subagent points at the call that started it', () => {
    const [outer, inner] = only(reportsOf(recorded('subagent')), 'tool-started');

    expect(outer?.call).toMatchObject({
      tool: 'Agent',
      title: 't-flow:code-reviewer · Review the diff',
      parent: null,
    });
    expect(inner?.call).toMatchObject({
      tool: 'Read',
      title: 'src/export/csv-stream.ts',
      parent: outer?.call.call,
    });
  });

  test('the task tools are told as the todo list, not as tool calls', () => {
    const reports = reportsOf(recorded('todos'));

    expect(only(reports, 'tool-started')).toEqual([]);
    expect(only(reports, 'planned').map((report) => report.todos)).toEqual([
      [{ text: 'Add the token bucket', state: 'pending' }],
      [{ text: 'Add the token bucket', state: 'current' }],
    ]);
  });
});

describe('when Claude Code goes over to another model by itself', () => {
  const fallback = (scope: 'session' | 'local'): SDKMessage => ({
    type: 'system',
    subtype: 'model_refusal_fallback',
    trigger: 'refusal',
    direction: 'retry',
    scope,
    original_model: 'claude-opus-5-6',
    fallback_model: 'claude-sonnet-5-6',
    request_id: null,
    content: 'Switched to Sonnet 5.6.',
    uuid: '0a000000-0000-4000-8000-0000000000f1',
    session_id: '0a000000-0000-4000-8000-0000000000f2',
  });

  test('says which model the agent runs with from then on', () => {
    expect(reportsOf([fallback('session')])).toEqual([
      { kind: 'changed-model', model: 'claude-sonnet-5-6' },
    ]);
  });

  test('says nothing when only a subagent did: the agent’s own model stays', () => {
    expect(reportsOf([fallback('local')])).toEqual([]);
  });
});

describe('a turn that goes wrong', () => {
  test('ends with what a person can do about it, and names the messages it read', () => {
    const [ended] = only(reportsOf(recorded('notSignedIn')), 'turn-ended');

    expect(ended?.answered).toEqual(['0a000000-0000-4000-8000-00000000000a']);
    expect(ended?.failure).toContain(
      'Claude is not signed in. Sign in to Claude Code, or set ANTHROPIC_API_KEY',
    );
  });

  test('does not pass Claude Code’s own error text off as something the agent said', () => {
    expect(only(reportsOf(recorded('notSignedIn')), 'said')).toEqual([]);
  });
});

describe('a turn that Claude refuses since a limit of the plan is reached', () => {
  /** What Claude Code said of the limits to a real agent, here with the limit reached. */
  const told = (rate_limit_info: object): SDKMessage =>
    ({ type: 'rate_limit_event', rate_limit_info }) as unknown as SDKMessage;
  const fiveHours = { resetsAt: 1798436400, rateLimitType: 'five_hour' };
  const refused = {
    type: 'assistant',
    error: 'rate_limit',
    parent_tool_use_id: null,
    message: { content: [{ type: 'text', text: "You've hit your 5-hour limit" }] },
  } as unknown as SDKMessage;
  const ended = {
    type: 'result',
    subtype: 'success',
    is_error: true,
    result: "You've hit your 5-hour limit",
    total_cost_usd: 0,
    modelUsage: {},
  } as unknown as SDKMessage;
  const limitOf = (messages: SDKMessage[]) => only(reportsOf(messages), 'turn-ended')[0]?.limit;

  test('ends with which limit it is, and when it resets', () => {
    const rejected = told({ ...fiveHours, status: 'rejected' });
    const limit = { which: '5-hour', resetsAt: '2026-12-28T05:40:00.000Z' };

    expect(limitOf([rejected, refused, ended])).toEqual(limit);
    expect(limitOf([refused, rejected, ended])).toEqual(limit);
  });

  test.each([
    ['seven_day', 'weekly'],
    ['seven_day_opus', 'weekly'],
    ['overage', null],
  ])('calls the limit that Claude Code names %s: %s', (rateLimitType, which) => {
    const rejected = told({ ...fiveHours, rateLimitType, status: 'rejected' });

    expect(limitOf([rejected, refused, ended])?.which).toBe(which);
  });

  test('still says that a limit is reached when Claude Code tells nothing of it', () => {
    expect(limitOf([refused, ended])).toEqual({ which: null, resetsAt: null });
  });

  test('is not taken for one that ends well while a limit only runs low', () => {
    const low = told({ ...fiveHours, status: 'allowed_warning' });

    expect(limitOf([low, { ...ended, is_error: false } as SDKMessage])).toBeUndefined();
  });
});

test('what the agent left running in the background is counted, without what is Claude Code’s own', () => {
  const shell = { task_id: 'b1', task_type: 'local_bash', description: 'npm test' };
  const watcher = { task_id: 'b2', task_type: 'local_bash', description: 'git', ambient: true };
  const changedTo = (tasks: (typeof shell)[]): SDKMessage => ({
    type: 'system',
    subtype: 'background_tasks_changed',
    tasks,
    uuid: '00000000-0000-4000-8000-000000000001',
    session_id: 'session-1',
  });

  expect(reportsOf([changedTo([shell, watcher]), changedTo([watcher])])).toEqual([
    { kind: 'runs-behind', count: 1 },
    { kind: 'runs-behind', count: 0 },
  ]);
});
