import type { CanUseTool, PermissionResult } from '@anthropic-ai/claude-agent-sdk';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { expect } from 'vitest';
import type { KeptQuestion } from '../../../src/agents/agent-runtime.js';
import { Claude } from './claude.js';
import { calls, turnBegins } from './messages.js';

export interface ToolCall {
  tool: string;
  input: Record<string, unknown>;
}

/** Why Claude Code asks about a call, when it says so. */
type Why = Pick<Parameters<CanUseTool>[2], 'decisionReason' | 'blockedPath'>;

/** The calls that Claude Code asks T-Flow about, as it does of a real agent, and what T-Flow decides. */
export class AskedCalls {
  why: Why = {};
  last: ToolCall | null = null;
  /** What T-Flow decided on the last call. `null`: it has not yet, since it waits for the human. */
  decision: PermissionResult | null = null;
  /** The question of a call that a server before this one asked, and never had an answer to. */
  private left: KeptQuestion | null = null;
  private readonly cutShort = new AbortController();
  private made = 0;

  constructor(private readonly world: TFlowWorld) {}

  private get claude(): Claude {
    return this.world.its(Claude);
  }

  async startsAnAgent(setting: string): Promise<void> {
    const claude = this.claude;
    claude.permissions = permissionsIn(setting);
    await claude.startAgent();
    await this.setsToWork();
  }

  /** Claude Code tells of the call in its messages, and asks T-Flow about it beside them. */
  async makes(call: ToolCall): Promise<void> {
    this.made += 1;
    this.last = call;
    this.decision = null;
    const { claude, why } = this;
    const { process } = claude;
    const ask = process.options.canUseTool;
    if (!ask) throw new Error('Claude Code was not told to ask T-Flow about a call.');
    const [id, before] = [`call-${this.made}`, claude.heard.questions.length];
    await claude.does(() => {
      process.tells(calls(id, call.tool, call.input));
      const { signal } = this.cutShort;
      void ask(call.tool, call.input, { toolUseID: id, requestId: id, signal, ...why }).then(
        (decided) => {
          this.decision = decided;
        },
      );
    });
    // T-Flow may look at the disk before it decides, or asks.
    await expect
      .poll(() => this.decision !== null || claude.heard.questions.length > before)
      .toBe(true);
  }

  async makesItAgain(): Promise<void> {
    if (this.last === null) throw new Error('No step before this one made a call.');
    await this.makes(this.last);
  }

  /** What the human is asked now: T-Flow waits for the answer. */
  get question(): KeptQuestion {
    const question = this.claude.heard.questions.at(-1);
    if (!question) throw new Error('The human was asked nothing.');
    expect(this.decision).toBeNull();
    return question;
  }

  get wasNeverAsked(): boolean {
    return this.claude.heard.questions.length === 0;
  }

  async answers(answer: { option: string } | { text: string }): Promise<void> {
    const { claude } = this;
    const question = this.left ?? this.question;
    await claude.does(() => claude.agent.answer(question, answer));
  }

  async isCutShort(): Promise<void> {
    await this.claude.does(() => this.cutShort.abort());
  }

  /** The next server knows the question as it was kept, and the agent by what was stored of it. */
  async restarts(): Promise<void> {
    const { claude } = this;
    this.left = this.question;
    const stored = claude.agent.reference;
    await claude.agent.stop();
    claude.heard.questions.length = 0;
    await claude.pickUp(stored);
  }

  /** It is told something, and begins a turn: only an agent at work calls a tool. */
  private async setsToWork(): Promise<void> {
    const { claude } = this;
    await claude.does(() => claude.agent.instruct({ text: 'Go on.', holdsOutsideText: false }));
    await claude.does(() => claude.process.tells(turnBegins('claude-opus-5-6')));
  }
}

const SETTINGS = ['auto', 'accept-edits', 'ask', 'bypass'] as const;

/** The line of the settings file as a scenario writes it: `permissions: ask`. */
export function permissionsIn(line: string): (typeof SETTINGS)[number] {
  const setting = SETTINGS.find((one) => line === `permissions: ${one}`);
  if (!setting) throw new Error(`"${line}" is no setting of the permissions.`);
  return setting;
}
