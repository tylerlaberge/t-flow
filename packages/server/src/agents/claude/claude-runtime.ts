import type { Commands } from '../../system/commands.js';
import {
  type AgentAssignment,
  type AgentListener,
  AgentRuntime,
  type AgentSession,
  type RuntimeCheck,
} from '../agent-runtime.js';
import { type AgentMachine, ClaudeAgent } from './claude-agent.js';
import { ClaudeConversation } from './claude-conversation.js';
import type { ClaudeSetup } from './claude-launch.js';
import { SessionReference } from './session-reference.js';

/** How long Claude Code gets to start and say who is signed in. */
const CHECK_WITHIN_MS = 30_000;

/**
 * Runs each agent as a Claude Code process, through the Claude Agent SDK: the same Claude Code
 * the developer runs in the repository, with their sign-in, their settings and the project's
 * own, working in the worktree of its piece of work.
 */
export class ClaudeRuntime extends AgentRuntime {
  constructor(
    private readonly setup: ClaudeSetup,
    private readonly machine: AgentMachine & { commands: Commands },
    /** The repository's folder, to start Claude Code in when it is only asked a question. */
    private readonly directory: string,
  ) {
    super();
  }

  /** Starts Claude Code once, with no agent and no call to the model, and asks who is signed in. */
  async check(): Promise<RuntimeCheck> {
    const claude = new ClaudeConversation({
      cwd: this.directory,
      settingSources: [],
      persistSession: false,
    });
    let tooLate: NodeJS.Timeout | undefined;
    try {
      const { signedIn, plan } = await Promise.race([
        claude.signIn(),
        new Promise<never>((_resolve, reject) => {
          tooLate = setTimeout(
            () => reject(new Error('it did not answer in time')),
            CHECK_WITHIN_MS,
          );
        }),
      ]);
      if (!signedIn) {
        return {
          ok: false,
          text: 'Claude is not signed in: sign in to Claude Code, or set ANTHROPIC_API_KEY',
        };
      }
      return { ok: true, text: plan === null ? 'Claude signed in' : `Claude signed in · ${plan}` };
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      return { ok: false, text: `Claude Code did not start: ${why.split('\n')[0]}` };
    } finally {
      clearTimeout(tooLate);
      claude.end();
    }
  }

  async start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession> {
    return new ClaudeAgent(assignment, listener, null, this.setup, this.machine);
  }

  /**
   * Picks an agent up from what an earlier server stored. A reference that is not one of
   * Claude's, as after a change of runtime, begins a new agent.
   */
  async resume(
    assignment: AgentAssignment,
    reference: string,
    listener: AgentListener,
  ): Promise<AgentSession> {
    const known = SessionReference.read(reference);
    if (!known) return this.start(assignment, listener);
    await this.endWhatAnEarlierServerLeft(known.session);
    return new ClaudeAgent(assignment, listener, known, this.setup, this.machine);
  }

  /**
   * A Claude Code process outlives a server that was killed until the command it runs is over.
   * It is ended before its session is picked up, so that two processes never write one session.
   */
  private async endWhatAnEarlierServerLeft(session: string): Promise<void> {
    await this.machine.commands.run('pkill', ['-9', '-f', session], { cwd: this.directory });
  }
}
