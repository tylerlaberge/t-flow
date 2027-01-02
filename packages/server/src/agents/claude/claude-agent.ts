import type { Answer, Usage } from '@t-flow/contract';
import { Refusal } from '../../errors/refusal.js';
import type { Clock } from '../../system/clock.js';
import type { IdGenerator } from '../../system/id-generator.js';
import type { Log } from '../../system/log.js';
import {
  type AgentAssignment,
  type AgentListener,
  AgentSession,
  type Instruction,
  type KeptQuestion,
  type MessageForAgent,
} from '../agent-runtime.js';
import type { AgentReport } from './agent-report.js';
import { ClaudeConversation } from './claude-conversation.js';
import { ClaudeLaunch, type ClaudeSetup } from './claude-launch.js';
import { ContextGauge } from './context-gauge.js';
import { FailureWords, saysThereIsNoSession } from './failure-words.js';
import { MessageReader } from './message-reader.js';
import { Permissions } from './permissions.js';
import { ReportLine } from './report-line.js';
import type { RunningProcesses } from './running-processes.js';
import { SessionReference } from './session-reference.js';
import { TFlowTools } from './t-flow-tools.js';
import { ToolLines } from './tool-lines.js';
import { Turns } from './turns.js';
import { UsageMeter } from './usage-meter.js';
import type { Delivery } from './user-input.js';
import { WakeWatch } from './wake-watch.js';
import { WordsForAgent } from './words-for-agent.js';
import { WorktreeBounds } from './worktree-bounds.js';

/** What an agent takes from the machine it runs on. */
export interface AgentMachine {
  ids: IdGenerator;
  clock: Clock;
  log: Log;
}

/** Something an agent was told, and how it was delivered. */
interface Told {
  text: string;
  delivery: Delivery;
}

/**
 * One Claude agent, at work on one piece of work in its worktree. It is a Claude Code process
 * kept alive across turns: what T-Flow tells the agent goes in as messages, and what Claude Code
 * tells of the agent comes out as reports to T-Flow, in the order it happened. A process that
 * ends by itself is started again, from the same session, the next time the agent is told
 * something. Claude Code keeps a session by the folder it was in, and not for ever: where it has none
 * to go on from, the agent begins a new one, and is told the work itself first.
 */
export class ClaudeAgent extends AgentSession {
  private readonly line = new ReportLine();
  private readonly failures = new FailureWords();
  private readonly lines: ToolLines;
  private readonly permissions: Permissions;
  private readonly launch: ClaudeLaunch;
  private conversation: ClaudeConversation | null = null;
  private meter: UsageMeter | null = null;

  /** The id of the agent's Claude Code session, and whether Claude Code has it to go on from. */
  private session: string;
  private sessionExists: boolean;
  /** The counts Claude Code may have kept of the session, one of which its next process goes on from. */
  private kept: readonly Usage[];
  /** What the work has cost in all, as last reported. */
  private cost: Usage;
  /** The model the agent runs with, as last reported. */
  private model: string | null = null;
  /** All that the process which runs was told. */
  private told: Told[] = [];
  /** What the next process has to be told before anything else. */
  private owed: Told[] = [];
  /** Whether the agent has done anything in the process that runs. */
  private hasAnswered = false;
  /** Whether T-Flow has ended the agent. Another may be on the work from then on: this one starts nothing. */
  private isEnded = false;

  private readonly context: ContextGauge;
  private readonly turns = new Turns();
  private readonly wakeWatch = new WakeWatch(
    () => void this.line.add(() => this.heard(() => this.listener.stopped())),
  );
  private readonly words = new WordsForAgent();

  constructor(
    private readonly assignment: AgentAssignment,
    private readonly listener: AgentListener,
    /** What an earlier server stored of the agent, to pick it up from. `null`: a new agent. */
    known: SessionReference | null,
    setup: ClaudeSetup,
    private readonly machine: AgentMachine,
    /** Where its process is known while it runs. */
    private readonly processes: RunningProcesses,
  ) {
    super();
    this.lines = new ToolLines(assignment.worktree);
    this.permissions = new Permissions(
      setup.permissions,
      this.lines,
      new WorktreeBounds(assignment.worktree),
      listener,
      this.line,
    );
    this.launch = new ClaudeLaunch(setup, assignment, this.permissions);
    this.session = known?.session ?? machine.ids.uuid();
    this.sessionExists = known !== null;
    this.kept = known?.kept ?? [];
    this.cost = assignment.usage;
    this.context = new ContextGauge(machine.clock, (context) =>
      this.line.add(() => this.heard(() => listener.fillsContext(context))),
    );
  }

  get reference(): string {
    return new SessionReference(this.session, this.meter?.mayBeKept ?? this.kept).toString();
  }

  /** Outside text is sent as composed: were it typed, an `@path` in it would attach a file. */
  async instruct({ text, holdsOutsideText }: Instruction): Promise<void> {
    this.say(text, holdsOutsideText ? 'composed' : 'typed');
  }

  async tell(message: MessageForAgent): Promise<void> {
    this.say(this.words.ofMessage(message), 'typed');
  }

  /**
   * Gives the human's answer to the call that waits for it. After a restart, or once the wait
   * was cut short, no call waits any more: the agent is then told the question and its answer.
   */
  async answer(question: KeptQuestion, answer: Answer): Promise<void> {
    if (this.permissions.answer(question, answer)) return;
    this.say(this.words.ofLateAnswer(question, answer, this.permissions.allows(answer)), 'typed');
  }

  /** Stops the turn that runs. An agent that waits for a command stays where it is, once told. */
  async interrupt(): Promise<void> {
    if (!this.conversation) return;
    const isRunning = this.turns.isRunning;
    this.wakeWatch.end();
    this.turns.cutShort();
    if (isRunning) await this.conversation.interrupt();
  }

  /** Ends the process. What it has reported so far is taken in first. */
  async stop(): Promise<void> {
    this.isEnded = true;
    const conversation = this.conversation;
    this.conversation = null;
    this.wakeWatch.end();
    if (conversation) this.processes.remove(conversation);
    conversation?.end();
    await this.line.add(async () => this.closeTheCount());
  }

  /** Tells the agent something, starting its process first if none is running. */
  private say(text: string, delivery: Delivery): void {
    const conversation = this.conversation ?? this.open();
    const id = this.machine.ids.uuid();
    const all = [...this.owed, { text, delivery }];
    this.owed = [];
    this.told.push(...all);
    this.wakeWatch.end();
    this.turns.told(id);
    const isTyped = all.every((told) => told.delivery === 'typed');
    conversation.tell(
      id,
      all.map((told) => told.text).join('\n\n'),
      isTyped ? 'typed' : 'composed',
    );
  }

  /** Starts a process for the agent: on its session if Claude Code has it, else on a new one. */
  private open(): ClaudeConversation {
    const tools = new TFlowTools(this.listener, this.line);
    const reader = new MessageReader(this.lines, this.failures, this.machine.clock);
    this.meter = new UsageMeter(this.cost, this.kept);
    this.told = [];
    this.hasAnswered = false;
    const session = { id: this.session, exists: this.sessionExists };
    const conversation = new ClaudeConversation(this.launch.options(session, tools));
    this.conversation = conversation;
    this.processes.add(conversation);
    void this.follow(conversation, reader);
    return conversation;
  }

  /** Reads everything the process tells, and reports it in order, until the process ends. */
  private async follow(conversation: ClaudeConversation, reader: MessageReader): Promise<void> {
    let ended = 'it stopped by itself';
    try {
      for await (const message of conversation.messages) {
        // What a process still tells after T-Flow ended it is nobody's news.
        if (this.conversation !== conversation) return;
        const { reports, calls } = reader.read(message);
        void this.line.add(() => this.report(reports));
        for (const call of calls) this.line.reach(call);
      }
    } catch (error) {
      ended = error instanceof Error ? error.message : String(error);
    }
    await this.line.add(() => this.processEnded(conversation, ended));
  }

  /**
   * The process is gone. One that T-Flow did not end itself has failed: T-Flow is told, after
   * everything the process reported, and the agent's next process goes on from its session. Where the
   * agent had done nothing yet, nobody can say what it has read, so that process is told all of it again.
   */
  private async processEnded(conversation: ClaudeConversation, how: string): Promise<void> {
    if (this.conversation !== conversation) return;
    if (saysThereIsNoSession(`${how}\n${conversation.printed}`) && this.mayStartOver) {
      return this.startOver();
    }
    this.conversation = null;
    this.processes.remove(conversation);
    this.wakeWatch.end();
    this.turns.forget();
    this.closeTheCount();
    if (!this.hasAnswered) this.owed = this.told;
    if (!this.sessionExists) this.nameAnew();
    const why = this.failures.ofProcess(how, conversation.printed);
    await this.heard(() => this.listener.noted(this.reference));
    await this.heard(() => this.listener.failed(why));
  }

  /** Closes a process's count: what Claude Code may keep of it is what the next process goes on from. */
  private closeTheCount(): void {
    this.kept = this.meter?.mayBeKept ?? this.kept;
    this.meter = null;
  }

  /** Only where there was a session to go on from, and nothing was done without it. */
  private get mayStartOver(): boolean {
    return this.sessionExists && !this.hasAnswered;
  }

  /**
   * Begins a new session in place of one that Claude Code does not have. Nothing was done in the process
   * that found this out, so all it was told is told again, after the work itself. One that T-Flow has
   * stopped meanwhile hears it with whatever it is told next.
   */
  private async startOver(): Promise<void> {
    const { conversation, told } = this;
    const { introduction } = this.assignment;
    const isHeld = this.turns.isHeld;
    this.conversation = null;
    if (conversation) this.processes.remove(conversation);
    conversation?.end();
    this.wakeWatch.end();
    this.turns.forget();
    this.meter = null;
    this.sessionExists = false;
    this.nameAnew();
    const delivery = introduction.holdsOutsideText ? 'composed' : 'typed';
    this.owed = [{ text: introduction.text, delivery }, ...told];
    const last = isHeld ? undefined : this.owed.pop();
    if (last) this.say(last.text, last.delivery);
    await this.heard(() => this.listener.noted(this.reference));
    await this.heard(() => this.listener.startedOver(introduction.text));
  }

  /** Gives the session that is yet to begin a new name: Claude Code begins none by one that was used. */
  private nameAnew(): void {
    this.session = this.machine.ids.uuid();
    this.kept = [];
  }

  private async report(reports: readonly AgentReport[]): Promise<void> {
    for (const report of reports) await this.heard(() => this.tellTFlow(report));
  }

  private async tellTFlow(report: AgentReport): Promise<void> {
    switch (report.kind) {
      case 'has-no-session':
        if (this.isEnded) return;
        if (this.mayStartOver) return this.startOver();
        return this.listener.failed('Claude Code has lost the session of this agent.');
      case 'started':
        await this.turnBegan();
        return this.runningWith(report.model);
      case 'changed-model':
        return this.runningWith(report.model);
      case 'said':
        return this.listener.said(report.text);
      case 'thought':
        return this.listener.thought(report.seconds, report.text);
      case 'tool-started':
        return this.listener.toolStarted(report.call);
      case 'tool-finished':
        return this.listener.toolFinished(report.call);
      case 'tool-cut-off':
        return this.listener.toolCutOff(report.call);
      case 'planned':
        return this.listener.planned(report.todos);
      case 'spent':
        await this.spent(report);
        return this.readContext(report);
      case 'runs-behind':
        this.turns.runsBehind(report.count);
        if (report.count === 0) this.wakeWatch.nothingRuns();
        return;
      case 'turn-ended':
        return this.turnEnded(report);
      default: {
        const unknown: never = report;
        return unknown;
      }
    }
  }

  /** Claude Code names the model on every turn. T-Flow is told when it is a new one. */
  private async runningWith(model: string): Promise<void> {
    if (model === this.model) return;
    this.model = model;
    await this.listener.runsWith(model);
  }

  /** The agent has said something, so Claude Code has its session to go on from. */
  private async spent({ reading }: Extract<AgentReport, { kind: 'spent' }>): Promise<void> {
    this.sessionExists = true;
    this.hasAnswered = true;
    const cost = this.meter?.take(reading) ?? this.cost;
    const changed =
      cost.inputTokens !== this.cost.inputTokens ||
      cost.outputTokens !== this.cost.outputTokens ||
      cost.costUsd !== this.cost.costUsd;
    this.cost = cost;
    if (!changed) return;
    await this.listener.used(cost);
    // What Claude Code may keep of the session has moved on with the count.
    await this.listener.noted(this.reference);
  }

  /**
   * Whatever the agent spends moves its context. That is asked of its process on the side: the
   * reports that follow do not wait for the answer, which may never come from one that ends.
   */
  private readContext({ reading }: Extract<AgentReport, { kind: 'spent' }>): void {
    if (!this.conversation) return;
    if (reading.at === 'turn-end') void this.context.settled(this.conversation);
    else void this.context.moved(this.conversation);
  }

  /** A turn began. One that began by itself is news, or is stopped again if T-Flow holds the agent. */
  private async turnBegan(): Promise<void> {
    const beginning = this.turns.began();
    if (beginning === 'was-told') return;
    this.wakeWatch.end();
    if (beginning === 'woke') await this.listener.wentOn();
    else await this.conversation?.interrupt();
  }

  /**
   * A turn ended. T-Flow hears of it only when the agent now rests: not when T-Flow itself cut
   * the turn short, not when the agent was told more meanwhile, which it reads at once, and not
   * when it waits for a command of its own. A failure is news even then, and so is a limit.
   */
  private async turnEnded(report: Extract<AgentReport, { kind: 'turn-ended' }>): Promise<void> {
    const end = this.turns.ended(report.answered);
    if (end !== 'rests' && end !== 'waits') return;
    if (report.limit) await this.listener.reachedLimit(report.limit);
    else if (report.failure !== null) await this.listener.failed(report.failure);
    else if (end === 'waits') this.wakeWatch.begin();
    else await this.listener.stopped();
  }

  /** Tells T-Flow something. What T-Flow refuses of an agent's own account changes nothing here. */
  private async heard(tell: () => Promise<void>): Promise<void> {
    try {
      await tell();
    } catch (error) {
      if (error instanceof Refusal) return;
      this.machine.log.error(
        'T-Flow could not take in what a Claude agent reported.',
        error,
        this.assignment.work,
      );
    }
  }
}
