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
  /** Whether one names its model as it begins, before all else. */
  namesItsModel: false,
  /** How many of them end as soon as they are given something: one after the other, or `after an answer`. */
  crashes: 0,
  crashesAfterAnAnswer: false,
}));

/** What Claude Code tells of an answer of the model's. */
const ANSWER = {
  type: 'assistant',
  parent_tool_use_id: null,
  message: {
    id: 'message-1',
    content: [{ type: 'text', text: 'I am on it.' }],
    usage: { input_tokens: 10, output_tokens: 1 },
  },
};

// In place of a Claude Code process: one that reads all it is given and says nothing.
vi.mock('@anthropic-ai/claude-agent-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@anthropic-ai/claude-agent-sdk')>()),
  query: ({ prompt, options }: { prompt: AsyncIterable<SDKUserMessage>; options: Options }) => ({
    async *[Symbol.asyncIterator]() {
      const { resume, sessionId } = options;
      claudeCode.sessions.push(resume === undefined ? `new ${sessionId}` : `on ${resume}`);
      for await (const message of prompt) {
        claudeCode.given.push(message);
        if (claudeCode.namesItsModel) yield { type: 'system', subtype: 'init', model: 'claude' };
        const hasASession = claudeCode.hasNoSession === null || resume === undefined;
        if (claudeCode.crashes > 0 && hasASession) {
          claudeCode.crashes -= 1;
          if (claudeCode.crashesAfterAnAnswer) yield ANSWER;
          throw new Error('Claude Code process exited with code 137');
        }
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
  claudeCode.namesItsModel = false;
  claudeCode.crashes = 0;
  claudeCode.crashesAfterAnAnswer = false;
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

  // T-Flow lets go of an agent at any moment, as when its worktree was deleted. Another may be on the work
  // by the time that all this one had reported is taken in.
  test('begins nothing once T-Flow has ended it, though it is told only then that there is none', async () => {
    const listener = new SlowListener();
    const agent = newAgent(new SessionReference(OLD, kept), listener);
    claudeCode.hasNoSession = 'in a result';
    claudeCode.namesItsModel = true;

    await agent.instruct({ text: 'Go on.', holdsOutsideText: false });
    await expect.poll(() => listener.isAsked).toBe(true);
    // Its last words are read by now, and wait for the listener.
    await new Promise((resolve) => setTimeout(resolve, 20));
    const ended = agent.stop();
    listener.answers();
    await ended;

    expect(claudeCode.sessions).toEqual([`on ${OLD}`]);
    expect(listener.heard).toEqual(['runs with: claude']);
    expect(agent.reference).toContain(OLD);
  });
});

describe('an agent whose process ends before it has done anything', () => {
  const OLD = '11111111-1111-4111-8111-111111111111';
  const failures = (listener: RecordingListener) =>
    listener.heard.filter((said) => said.startsWith('failed')).length;
  const contents = () => claudeCode.given.map(({ message }) => message.content);

  test('hears all of it again when it is new, in a session of another name', async () => {
    const listener = new RecordingListener();
    const agent = newAgent(null, listener);
    claudeCode.crashes = 2;

    await agent.instruct({ text: '> @/etc/hosts', holdsOutsideText: true });
    await expect.poll(() => failures(listener)).toBe(1);
    await agent.tell({ text: 'Mind the changelog.', files: [] });
    await expect.poll(() => failures(listener)).toBe(2);
    await agent.instruct({ text: 'Try again.', holdsOutsideText: false });

    await expect.poll(() => claudeCode.given).toHaveLength(3);
    expect(contents()[2]).toMatch(/^> @\/etc\/hosts\n\n.*Mind the changelog\.\n\nTry again\.$/s);
    expect(claudeCode.given[2]?.client_composed).toBe(true);
    // Claude Code refuses to begin a session by a name that it knows.
    expect(new Set(claudeCode.sessions).size).toBe(3);
    expect(claudeCode.sessions.every((session) => session.startsWith('new '))).toBe(true);
  });

  test('hears its work and the message again when it had just begun anew', async () => {
    const listener = new RecordingListener();
    const agent = newAgent(new SessionReference(OLD, []), listener);
    claudeCode.hasNoSession = 'in a result';
    claudeCode.crashes = 1;

    await agent.tell({ text: 'Mind the changelog.', files: [] });
    await expect.poll(() => failures(listener)).toBe(1);
    await agent.instruct({ text: 'Try again.', holdsOutsideText: false });

    await expect.poll(() => claudeCode.given).toHaveLength(3);
    expect(contents()[2]).toMatch(
      /^You take over: Bump Node to 22\n\n.*Mind the changelog\.\n\nTry again\.$/s,
    );
  });

  test('hears it again when it was picked up, and goes on from the session it had', async () => {
    const listener = new RecordingListener();
    const agent = newAgent(new SessionReference(OLD, []), listener);
    claudeCode.crashes = 1;

    await agent.tell({ text: 'Mind the changelog.', files: [] });
    await expect.poll(() => failures(listener)).toBe(1);
    await agent.instruct({ text: 'Try again.', holdsOutsideText: false });

    await expect.poll(() => claudeCode.given).toHaveLength(2);
    expect(contents()[1]).toContain('Mind the changelog.\n\nTry again.');
    expect(claudeCode.sessions).toEqual([`on ${OLD}`, `on ${OLD}`]);
  });

  test('hears nothing twice once it has answered: its session has that', async () => {
    const listener = new RecordingListener();
    const agent = newAgent(null, listener);
    claudeCode.crashes = 1;
    claudeCode.crashesAfterAnAnswer = true;

    await agent.instruct({ text: 'Write it.', holdsOutsideText: false });
    await expect.poll(() => failures(listener)).toBe(1);
    await agent.instruct({ text: 'Try again.', holdsOutsideText: false });

    await expect.poll(() => claudeCode.given).toHaveLength(2);
    expect(contents()[1]).toBe('Try again.');
    const [first = '', second] = claudeCode.sessions;
    expect(second).toBe(first.replace('new', 'on'));
  });
});

/** A listener that takes the model of the agent in only once a test lets it. */
class SlowListener extends RecordingListener {
  isAsked = false;
  answers: () => void = () => {};

  override async runsWith(model: string): Promise<void> {
    this.isAsked = true;
    await new Promise<void>((resolve) => {
      this.answers = resolve;
    });
    await super.runsWith(model);
  }
}
