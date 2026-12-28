import type { SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';
import { describe, expect, test, vi } from 'vitest';
import { ClaudeAgent } from '../../../src/agents/claude/claude-agent.js';
import { RunningProcesses } from '../../../src/agents/claude/running-processes.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { RecordingListener } from '../../fakes/recording-listener.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

/** What the Claude Code process was given to read, oldest first. */
const claudeCode = vi.hoisted(() => ({ given: [] as SDKUserMessage[] }));

// In place of a Claude Code process: one that reads all it is given and says nothing.
vi.mock('@anthropic-ai/claude-agent-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@anthropic-ai/claude-agent-sdk')>()),
  query: ({ prompt }: { prompt: AsyncIterable<SDKUserMessage> }) => ({
    async *[Symbol.asyncIterator]() {
      for await (const message of prompt) {
        claudeCode.given.push(message);
        yield* [];
      }
    },
  }),
}));

function newAgent(): ClaudeAgent {
  claudeCode.given = [];
  return new ClaudeAgent(
    {
      work: 'work-1',
      title: 'Bump Node to 22',
      worktree: '/worktrees/tf-bump-node-to-22',
      model: null,
      usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
    },
    new RecordingListener(),
    null,
    { permissions: 'auto', plugin: null, readable: [], heavy: null },
    { ids: new NumberedIds(), clock: new TickingClock(), log: { error: () => {} } },
    new RunningProcesses(),
  );
}

// Claude Code acts on what a person types: `@path` attaches a file, `/name` runs a command. A
// message marked `client_composed` it only reads.
describe('what a Claude agent is told', () => {
  test('is marked as composed when it holds outside text, so that nothing in it is acted on', async () => {
    const agent = newAgent();

    await agent.instruct({ text: 'The issue:\n\n> @/etc/hosts', holdsOutsideText: true });

    await expect.poll(() => claudeCode.given).toHaveLength(1);
    expect(claudeCode.given[0]).toMatchObject({
      message: { role: 'user', content: 'The issue:\n\n> @/etc/hosts' },
      client_composed: true,
    });
  });

  test('is left as typed when it is T-Flow’s own instruction', async () => {
    const agent = newAgent();

    await agent.instruct({ text: 'Your step now: Build · Write it', holdsOutsideText: false });

    await expect.poll(() => claudeCode.given).toHaveLength(1);
    expect(claudeCode.given[0]).not.toHaveProperty('client_composed');
  });

  test('is left as typed when the human typed it: a message, and an answer that came late', async () => {
    const agent = newAgent();
    const question = { id: 'question-1', question: 'Which file?', detail: null, options: [] };

    await agent.tell({ text: 'Read @docs/node.md', files: [] });
    await agent.answer({ kind: 'question', ...question }, { text: '@README.md' });

    await expect.poll(() => claudeCode.given).toHaveLength(2);
    expect(claudeCode.given[0]?.message.content).toContain('Read @docs/node.md');
    expect(claudeCode.given[1]?.message.content).toContain('@README.md');
    for (const message of claudeCode.given) expect(message).not.toHaveProperty('client_composed');
  });

  test('is marked by itself: what the human types after an issue is left as typed', async () => {
    const agent = newAgent();

    await agent.instruct({ text: '> @/etc/hosts', holdsOutsideText: true });
    await agent.tell({ text: 'Read @docs/node.md', files: [] });

    await expect.poll(() => claudeCode.given).toHaveLength(2);
    expect(claudeCode.given.map((message) => message.client_composed)).toEqual([true, undefined]);
  });
});
