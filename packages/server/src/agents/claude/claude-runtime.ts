import type { Models, PlanUsage } from '@t-flow/contract';
import { A_LOOK_MS, type Commands } from '../../system/commands.js';
import {
  type AgentAssignment,
  type AgentListener,
  AgentRuntime,
  type AgentSession,
  type RuntimeCheck,
  type WritingRequest,
} from '../agent-runtime.js';
import { type AgentMachine, ClaudeAgent } from './claude-agent.js';
import { ClaudeConversation, type SignIn } from './claude-conversation.js';
import type { ClaudeSetup } from './claude-launch.js';
import { ClaudeSettings } from './claude-settings.js';
import { ClaudeWriter } from './claude-writer.js';
import { inTime } from './in-time.js';
import { ModelList, type OfferedModel } from './model-list.js';
import { PlanFollower } from './plan-follower.js';
import { RunningProcesses } from './running-processes.js';
import { SessionReference } from './session-reference.js';

/** How long Claude Code gets to start and answer a question. */
const ANSWER_WITHIN_MS = 30_000;

/** Who is signed in to Claude Code, and the models it offers them. */
interface ClaudeAccount {
  signIn: SignIn;
  offered: OfferedModel[];
}

/**
 * Runs each agent as a Claude Code process, through the Claude Agent SDK: the same Claude Code
 * the developer runs in a repository, with their sign-in, their settings and the project's
 * own, working in the worktree of its piece of work.
 */
export class ClaudeRuntime extends AgentRuntime {
  private readonly settings: ClaudeSettings;
  private readonly processes = new RunningProcesses();
  private asked: Promise<ClaudeAccount> | null = null;

  constructor(
    private readonly setup: Omit<ClaudeSetup, 'readable'>,
    private readonly machine: AgentMachine & { commands: Commands },
    /** A folder of the developer's own, to start Claude Code in when it is only asked a question. */
    private readonly directory: string,
    /** The folder of attached files that the agent of a piece of work may read. */
    private readonly filesFor: (work: string) => string,
  ) {
    super();
    this.settings = new ClaudeSettings(process.env);
  }

  async check(): Promise<RuntimeCheck> {
    try {
      const { signedIn, plan } = (await this.account()).signIn;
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
    }
  }

  /**
   * The models are those the account had when the server started. The default is read anew each
   * time, since the developer may change it in Claude Code at any moment.
   */
  async models(directory: string | null): Promise<Models> {
    try {
      const [{ offered }, named] = await Promise.all([
        this.account(),
        this.settings.model(directory ?? this.directory),
      ]);
      const list = new ModelList(offered);
      return { default: list.defaultFor(named), models: list.models };
    } catch (error) {
      this.machine.log.error('The models Claude Code offers could not be read.', error);
      return { default: null, models: [] };
    }
  }

  followPlan(told: (usage: PlanUsage | null) => void): () => void {
    const follower = new PlanFollower(
      {
        running: () => this.processes.newest?.planUsage() ?? null,
        started: () => this.askClaudeCode((claude) => claude.planUsage()),
      },
      told,
      this.machine.log,
    );
    follower.start();
    return () => follower.stop();
  }

  /** With no model named it is the developer's own choice: a text is written for no project. */
  async write({ text, model }: WritingRequest, until: AbortSignal): Promise<string> {
    const writer = new ClaudeWriter(this.machine, this.directory);
    return writer.write(
      { text, model: model ?? (await this.settings.model(this.directory)) },
      until,
    );
  }

  async start(assignment: AgentAssignment, listener: AgentListener): Promise<AgentSession> {
    const setup = this.setupFor(assignment);
    return new ClaudeAgent(assignment, listener, null, setup, this.machine, this.processes);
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
    const setup = this.setupFor(assignment);
    return new ClaudeAgent(assignment, listener, known, setup, this.machine, this.processes);
  }

  private setupFor({ work }: AgentAssignment): ClaudeSetup {
    return { ...this.setup, readable: [this.filesFor(work)] };
  }

  /** What Claude Code says of the account that is signed in. It is asked once, or again if that failed. */
  private account(): Promise<ClaudeAccount> {
    this.asked ??= this.askOfTheAccount().catch((error: unknown) => {
      this.asked = null;
      throw error;
    });
    return this.asked;
  }

  /** Who is signed in and what they may use, asked of one process. */
  private askOfTheAccount(): Promise<ClaudeAccount> {
    return this.askClaudeCode(async (claude) => {
      const [signIn, offered] = await Promise.all([claude.signIn(), this.offeredBy(claude)]);
      return { signIn, offered };
    });
  }

  /** Starts Claude Code only to ask it something: with no agent, and no call to the model. */
  private async askClaudeCode<Answer>(
    question: (claude: ClaudeConversation) => Promise<Answer>,
  ): Promise<Answer> {
    const claude = new ClaudeConversation({
      cwd: this.directory,
      settingSources: [],
      persistSession: false,
    });
    try {
      return await inTime(question(claude), ANSWER_WITHIN_MS);
    } finally {
      claude.end();
    }
  }

  /** The models, or none when Claude Code cannot list them: agents run all the same, on the default. */
  private async offeredBy(claude: ClaudeConversation): Promise<OfferedModel[]> {
    try {
      return await claude.models();
    } catch (error) {
      this.machine.log.error('Claude Code did not say which models there are.', error);
      return [];
    }
  }

  /**
   * A Claude Code process outlives a server that was killed until the command it runs is over.
   * It is ended before its session is picked up, so that two processes never write one session.
   */
  private async endWhatAnEarlierServerLeft(session: string): Promise<void> {
    await this.machine.commands.run('pkill', ['-9', '-f', session], {
      cwd: this.directory,
      within: A_LOOK_MS,
    });
  }
}
