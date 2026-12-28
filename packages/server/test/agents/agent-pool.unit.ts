import { describe, expect, test } from 'vitest';
import { AgentPool, type AgentPoolParts } from '../../src/agents/agent-pool.js';
import {
  type AgentAssignment,
  AgentRuntime,
  AgentSession,
  type Instruction,
  type RuntimeCheck,
} from '../../src/agents/agent-runtime.js';
import { ModelChoice } from '../../src/models/model-choice.js';
import type { AgentOrder } from '../../src/work/follow-ups.js';
import { twoStageFlow } from '../fakes/flows.js';
import { RecordingListener } from '../fakes/recording-listener.js';

const MODEL = { modelPicked: null, flow: twoStageFlow() };
const USAGE = { inputTokens: 0, outputTokens: 0, costUsd: 0 };

describe('an agent that finished the last step', () => {
  test('is ended without waiting for it, since it waits in its own handoff', async () => {
    const runtime = new BusyRuntime();
    const pool = poolOf(runtime);
    await pool.carryOut(instructing('work-1', 'Merge it.'));

    await pool.carryOut({ kind: 'dismiss', work: 'work-1' });
    await pool.carryOut(instructing('work-2', 'Write it.'));

    expect(runtime.heard).toEqual(['work-1: Merge it.', 'work-1 is ended', 'work-2: Write it.']);
  });

  test('is told of in the log when it cannot be ended', async () => {
    const runtime = new BusyRuntime(() => Promise.reject(new Error('It is gone already.')));
    const logged: string[] = [];
    const pool = poolOf(runtime, logged);
    await pool.carryOut(instructing('work-1', 'Merge it.'));

    await pool.carryOut({ kind: 'dismiss', work: 'work-1' });

    await expect.poll(() => logged).toEqual(['The agent of "work-1" could not be stopped.']);
  });
});

describe('an agent that has nowhere to work', () => {
  test('is not started, and what it was to be told is told back', async () => {
    const runtime = new BusyRuntime();
    const heard = new RecordingListener();
    const pool = poolOf(runtime, [], {
      workplaces: {
        forAgent: () => Promise.reject(new Error('Its worktree is gone.')),
        isGone: async () => true,
      },
      listenerOf: () => heard,
    });

    await pool.carryOut(instructing('work-1', 'Go on.'));
    await pool.carryOut({ kind: 'tell', work: 'work-1', message: { text: 'Well?', files: [] } });

    expect(runtime.heard).toEqual([]);
    expect(heard.heard).toEqual([
      'failed: Its worktree is gone., untold: Go on.',
      'failed: Its worktree is gone.',
    ]);
  });
});

describe('an agent whose worktree was deleted while it was here', () => {
  test('is let go, and told nothing in a folder that is not there', async () => {
    const runtime = new BusyRuntime();
    let isGone = false;
    const pool = poolOf(runtime, [], {
      workplaces: {
        forAgent: async (id) => (isGone ? Promise.reject(new Error('Gone.')) : `/${id}`),
        isGone: async () => isGone,
      },
    });
    await pool.carryOut(instructing('work-1', 'Write it.'));

    isGone = true;
    await pool.carryOut(instructing('work-1', 'Go on.'));

    expect(runtime.heard).toEqual(['work-1: Write it.', 'work-1 is ended']);
  });
});

function instructing(work: string, text: string): AgentOrder {
  return { kind: 'instruct', work, instruction: { text, holdsOutsideText: false } };
}

function poolOf(
  runtime: AgentRuntime,
  logged: string[] = [],
  unusual: Partial<AgentPoolParts> = {},
): AgentPool {
  return new AgentPool({
    runtime,
    works: {
      find: (id) => ({ title: id, usage: USAGE, agentReference: null, ...MODEL }),
      keepAgentReference: () => {},
    },
    modelChoice: new ModelChoice(null),
    heavy: { shellOf: () => undefined },
    workplaces: { forAgent: async (id) => `/${id}`, isGone: async () => false },
    introductionOf: (id) => ({ text: `You take over ${id}.`, holdsOutsideText: false }),
    listenerOf: () => new RecordingListener(),
    log: { error: (message) => void logged.push(message) },
    ...unusual,
  });
}

/** Runs agents that are in the middle of something, so that their end takes as long as it says. */
class BusyRuntime extends AgentRuntime {
  readonly heard: string[] = [];

  constructor(private readonly ending: () => Promise<void> = () => new Promise(() => {})) {
    super();
  }

  async check(): Promise<RuntimeCheck> {
    return { ok: true, text: 'ready' };
  }

  async models() {
    return { default: null, models: [] };
  }

  followPlan(): () => void {
    return () => {};
  }

  async write(): Promise<string> {
    return '';
  }

  async start({ work }: AgentAssignment): Promise<AgentSession> {
    return new BusyAgent(work, this.heard, this.ending);
  }

  async resume(assignment: AgentAssignment): Promise<AgentSession> {
    return this.start(assignment);
  }
}

class BusyAgent extends AgentSession {
  readonly reference = 'busy';

  constructor(
    private readonly work: string,
    private readonly heard: string[],
    private readonly ending: () => Promise<void>,
  ) {
    super();
  }

  async instruct({ text }: Instruction): Promise<void> {
    this.heard.push(`${this.work}: ${text}`);
  }

  async tell(): Promise<void> {}
  async answer(): Promise<void> {}
  async interrupt(): Promise<void> {}

  async stop(): Promise<void> {
    this.heard.push(`${this.work} is ended`);
    await this.ending();
  }
}
