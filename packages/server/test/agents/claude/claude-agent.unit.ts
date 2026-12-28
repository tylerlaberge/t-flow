import type { Options, SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';
import { describe, expect, test, vi } from 'vitest';
import { ClaudeAgent } from '../../../src/agents/claude/claude-agent.js';
import { RunningProcesses } from '../../../src/agents/claude/running-processes.js';
import { SessionReference } from '../../../src/agents/claude/session-reference.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { RecordingListener } from '../../fakes/recording-listener.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

const claudeCode = vi.hoisted(() => ({
  /** What the Claude Code processes were given to read, oldest first. */
  given: [] as SDKUserMessage[],
  /** The session each was started on: one to go on from, or a new one. */
  sessions: [] as string[],
  /** How one ends that is asked to go on from a session, as Claude Code does without that session. */
  hasNoSession: null as 'in a result' | 'on its way out' | null,
  /** Whether it says so of a new session as well, which it never should. */
  isBroken: false,
}));

// In place of a Claude Code process: one that reads all it is given and says nothing.
vi.mock('@anthropic-ai/claude-agent-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@anthropic-ai/claude-agent-sdk')>()),
  query: ({ prompt, options }: { prompt: AsyncIterable<SDKUserMessage>; options: Options }) => ({
    async *[Symbol.asyncIterator]() {
      const { resume, sessionId } = options;
      claudeCode.sessions.push(resume === undefined ? `new ${sessionId}` : `on ${resume}`);
      for await (const message of prompt) {
        claudeCode.given.push(message);
        if (claudeCode.hasNoSession === null) continue;
        if (resume === undefined && !claudeCode.isBroken) continue;
        const said = `No conversation found with session ID: ${resume ?? sessionId}`;
        if (claudeCode.hasNoSession === 'in a result') {
          yield { type: 'result', subtype: 'error_during_execution', errors: [said] };
        } else {
          options.stderr?.(`${said}\n`);
        }
        throw new Error('Claude Code process exited with code 1');
      }
    },
    close: () => {},
    interrupt: async () => {},
  }),
}));

function newAgent(
  known: SessionReference | null = null,
  listener = new RecordingListener(),
): ClaudeAgent {
  claudeCode.given = [];
  claudeCode.sessions = [];
  claudeCode.hasNoSession = null;
  claudeCode.isBroken = false;
  return new ClaudeAgent(
    {
      work: 'work-1',
      title: 'Bump Node to 22',
      worktree: '/worktrees/tf-bump-node-to-22',
      model: null,
      usage: { inputTokens: 0, outputTokens: 0, costUsd: 0 },
      introduction: { text: 'You take over: Bump Node to 22', holdsOutsideText: false },
    },
    listener,
    known,
    { permissions: 'auto', readable: [], heavy: null },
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

// Claude Code keeps a session by the folder it was in, and only for so long. An agent whose worktree was
// made anew somewhere else may have none to go on from.
describe('an agent that is picked up, when Claude Code does not have its session', () => {
  const OLD = '11111111-1111-4111-8111-111111111111';
  const kept = [{ inputTokens: 900, outputTokens: 90, costUsd: 1 }];

  for (const how of ['in a result', 'on its way out'] as const) {
    test(`says so ${how}: begins a new one, and is told the work before all else`, async () => {
      const listener = new RecordingListener();
      const agent = newAgent(new SessionReference(OLD, kept), listener);
      claudeCode.hasNoSession = how;

      await agent.instruct({ text: 'Your worktree was made anew.', holdsOutsideText: false });

      await expect.poll(() => claudeCode.given).toHaveLength(2);
      const [first, second] = claudeCode.sessions;
      expect(first).toBe(`on ${OLD}`);
      expect(second).toMatch(/^new /);
      expect(second).not.toContain(OLD);
      expect(claudeCode.given[1]?.message.content).toBe(
        'You take over: Bump Node to 22\n\nYour worktree was made anew.',
      );
      await expect
        .poll(() => listener.heard)
        .toEqual(['started over: You take over: Bump Node to 22']);
      // What is stored of it from now on is the new session, with nothing kept of the old one's count.
      expect(agent.reference).not.toContain(OLD);
      expect(agent.reference).toContain('"kept":[]');
    });
  }

  test('is told nothing by itself when it was stopped meanwhile, and all of it with the next word', async () => {
    const listener = new RecordingListener();
    const agent = newAgent(new SessionReference(OLD, []), listener);
    claudeCode.hasNoSession = 'on its way out';

    await agent.instruct({ text: '> @/etc/hosts', holdsOutsideText: true });
    void agent.interrupt().catch(() => undefined);
    await expect.poll(() => listener.heard).toHaveLength(1);
    expect(claudeCode.sessions).toEqual([`on ${OLD}`]);
    await agent.tell({ text: 'Go on.', files: [] });

    await expect.poll(() => claudeCode.given).toHaveLength(2);
    expect(claudeCode.given[1]?.message.content).toContain('You take over: Bump Node to 22');
    expect(claudeCode.given[1]?.message.content).toContain('> @/etc/hosts\n\n');
    expect(claudeCode.given[1]?.message.content).toContain('Go on.');
    // An issue is in it, so nothing in it may work as if it had been typed.
    expect(claudeCode.given[1]?.client_composed).toBe(true);
  });

  for (const how of ['in a result', 'on its way out'] as const) {
    test(`fails when there is no new one either, said ${how}: it does not begin over and over`, async () => {
      const listener = new RecordingListener();
      const agent = newAgent(new SessionReference(OLD, []), listener);
      claudeCode.hasNoSession = how;
      claudeCode.isBroken = true;

      await agent.instruct({ text: 'Go on.', holdsOutsideText: false });

      await expect.poll(() => listener.heard.some((said) => said.startsWith('failed'))).toBe(true);
      expect(claudeCode.sessions).toHaveLength(2);
    });
  }
});
