import { describe, expect, test } from 'vitest';
import { AgentPool } from '../../src/agents/agent-pool.js';
import {
  type AgentAssignment,
  AgentRuntime,
  AgentSession,
  type RuntimeCheck,
} from '../../src/agents/agent-runtime.js';
import { ModelChoice } from '../../src/models/model-choice.js';
import { twoStageFlow } from '../fakes/flows.js';
import { RecordingListener } from '../fakes/recording-listener.js';

const MODEL = { modelPicked: null, flow: twoStageFlow() };
const USAGE = { inputTokens: 0, outputTokens: 0, costUsd: 0 };

describe('an agent that finished the last step', () => {
  test('is ended without waiting for it, since it waits in its own handoff', async () => {
    const runtime = new BusyRuntime();
    const pool = poolOf(runtime);
    await pool.carryOut({ kind: 'instruct', work: 'work-1', text: 'Merge it.' });

    await pool.carryOut({ kind: 'dismiss', work: 'work-1' });
    await pool.carryOut({ kind: 'instruct', work: 'work-2', text: 'Write it.' });

    expect(runtime.heard).toEqual(['work-1: Merge it.', 'work-1 is ended', 'work-2: Write it.']);
  });

  test('is told of in the log when it cannot be ended', async () => {
    const runtime = new BusyRuntime(() => Promise.reject(new Error('It is gone already.')));
    const logged: string[] = [];
    const pool = poolOf(runtime, logged);
    await pool.carryOut({ kind: 'instruct', work: 'work-1', text: 'Merge it.' });

    await pool.carryOut({ kind: 'dismiss', work: 'work-1' });

    await expect.poll(() => logged).toEqual(['The agent of "work-1" could not be stopped.']);
  });
});

function poolOf(runtime: AgentRuntime, logged: string[] = []): AgentPool {
  return new AgentPool(
    runtime,
    {
      find: (id) => ({
        title: id,
        usage: USAGE,
        worktree: `/${id}`,
        agentReference: null,
        ...MODEL,
      }),
      keepAgentReference: () => {},
    },
    new ModelChoice(null),
    { shellOf: () => undefined },
    () => new RecordingListener(),
    { error: (message) => void logged.push(message) },
  );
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

  async instruct(text: string): Promise<void> {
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
