import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import type { Usage } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { AgentAssignment, AgentSession } from '../../../src/agents/agent-runtime.js';
import { ClaudeRuntime } from '../../../src/agents/claude/claude-runtime.js';
import { SessionReference } from '../../../src/agents/claude/session-reference.js';
import type { HeavySetting, Permissions } from '../../../src/settings/settings.js';
import { type CommandResult, Commands } from '../../../src/system/commands.js';
import { ClaudeCode, type ClaudeCodeProcess } from '../../fakes/claude-code.js';
import { HeldTime } from '../../fakes/held-time.js';
import { NumberedIds } from '../../fakes/numbered-ids.js';
import { RecordingListener } from '../../fakes/recording-listener.js';

const NEWS = ['stopped', 'went on', 'failed', 'reached'];

const NOTHING: Usage = { inputTokens: 0, outputTokens: 0, costUsd: 0 };

/** The session of an agent that an earlier server had, and what that had counted of it. */
export const OLD_SESSION = '11111111-1111-4111-8111-111111111111';
const OLD_COUNT: Usage = { inputTokens: 900, outputTokens: 90, costUsd: 1 };

/** T-Flow ends a process that an earlier server left before it picks its agent up. Here nothing is run. */
class NoPrograms extends Commands {
  async run(): Promise<CommandResult> {
    return { ran: false };
  }
}

/**
 * T-Flow's side of a Claude agent, whole, with Claude Code played by the scenario: what T-Flow is told of the
 * agent is in `heard`. No server runs, and no Claude.
 */
export class Claude {
  readonly code = new ClaudeCode();
  readonly time = new HeldTime();
  readonly heard = new RecordingListener();
  /** What went to the log. */
  readonly logged: string[] = [];
  /** The work that each of those is about, as the log was told. `null`: it was told of none. */
  readonly loggedAbout: (string | null)[] = [];
  /** The settings, and what the agent is started on, for a step to change before there is an agent. */
  permissions: Permissions = 'auto';
  heavy: HeavySetting | null = null;
  readonly assignment: AgentAssignment = {
    work: 'work-1',
    title: 'Bump Node to 22',
    worktree: '/worktrees/tf-rate-limit',
    model: null,
    usage: NOTHING,
    introduction: { text: 'You take over: Bump Node to 22', holdsOutsideText: false },
  };
  private made: ClaudeRuntime | null = null;
  private session: AgentSession | null = null;

  constructor(world: TFlowWorld) {
    this.code.begin();
    void world.closing.add(async () => {
      await this.session?.stop();
      this.time.release();
      this.code.end();
    });
  }

  get runtime(): ClaudeRuntime {
    this.made ??= new ClaudeRuntime(
      { permissions: this.permissions, heavy: this.heavy },
      {
        ids: new NumberedIds(),
        clock: this.time,
        log: {
          error: (message: string, _cause?: unknown, work?: string) => {
            this.logged.push(message);
            this.loggedAbout.push(work ?? null);
          },
        },
        commands: new NoPrograms(),
      },
      '/',
      (work) => `/files/${work}`,
    );
    return this.made;
  }

  get agent(): AgentSession {
    if (this.session === null) throw new Error('No step before this one has a Claude agent.');
    return this.session;
  }

  async startAgent(listener = this.heard): Promise<void> {
    this.session = await this.runtime.start(this.assignment, listener);
  }

  /** The agent as a later server has it, which reads what the one before stored of it. */
  async pickUp(stored: string, listener = this.heard): Promise<void> {
    this.session = await this.runtime.resume(this.assignment, stored, listener);
  }

  pickUpAnOldOne(listener = this.heard): Promise<void> {
    return this.pickUp(new SessionReference(OLD_SESSION, [OLD_COUNT]).toString(), listener);
  }

  /** The process that T-Flow started last. */
  get process(): ClaudeCodeProcess {
    const newest = this.code.processes.at(-1);
    if (!newest) throw new Error('T-Flow has not started Claude Code.');
    return newest;
  }

  /** What Claude Code was given in all its processes, in words, the oldest first. */
  get given(): { text: string; sentAs: 'typed' | 'composed' }[] {
    return this.code.processes.flatMap((process) => givenTo(process));
  }

  /** The ids of these messages, by their words, as the end of a turn names what it read. */
  idsOf(...words: string[]): string[] {
    return words.map((text) => {
      const message = this.process.given.find((one) => one.message.content === text);
      if (message?.uuid === undefined) throw new Error(`Claude Code was not given "${text}".`);
      return message.uuid;
    });
  }

  /** The ids of all it was given. */
  get idsOfAll(): string[] {
    return this.process.given.flatMap(({ uuid }) => uuid ?? []);
  }

  /** Claude Code tells of the agent, and T-Flow takes it in. */
  async tellsOf(...messages: SDKMessage[]): Promise<void> {
    await this.does(() => this.process.tells(...messages));
  }

  /** All that T-Flow was told of how the agent's turns began and ended: in `heard`, the oldest first. */
  get news(): string[] {
    return this.heard.heard.filter((said) => NEWS.some((news) => said.startsWith(news)));
  }

  /** Does something, and waits until all that it leads to has happened. Nothing of it leaves this process. */
  async does(what: () => unknown): Promise<void> {
    await this.time.inside(what);
    await this.isQuiet();
  }

  async isQuiet(): Promise<void> {
    for (let round = 0; round < 5; round += 1) {
      await new Promise((resolve) => setImmediate(resolve));
    }
  }
}

export function givenTo(process: ClaudeCodeProcess) {
  return process.given.map(({ message, client_composed: isComposed }) => ({
    text: String(message.content),
    sentAs: isComposed === true ? ('composed' as const) : ('typed' as const),
  }));
}
