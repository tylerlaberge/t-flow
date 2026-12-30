import type { Options, SDKMessage, SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';

/** The Claude Code of the scenario that runs, if it plays one. */
let played: ClaudeCode | null = null;

/** In the place of the Agent SDK's own, for every feature: `steps/index.ts` sees to that. */
export function query(start: { prompt: AsyncIterable<SDKUserMessage>; options: Options }) {
  if (played === null) throw new Error('No feature starts the real Claude Code.');
  return played.start(start.prompt, start.options);
}

/** What Claude Code answers when it is asked something with no call to the model. */
type Answer = () => Promise<unknown>;

const DOES_NOT_SAY: Answer = async () => {
  throw new Error('Claude Code does not say.');
};

/**
 * Claude Code as a scenario plays it. Each process that T-Flow starts reads all it is given, does nothing by
 * itself, and tells what a step has it tell.
 */
export class ClaudeCode {
  /** Every process that T-Flow started, the oldest first. */
  readonly processes: ClaudeCodeProcess[] = [];
  /** How full it says that the context of an agent is, and how much of the plan is used. */
  context: Answer = DOES_NOT_SAY;
  plan: Answer = DOES_NOT_SAY;

  begin(): void {
    played = this;
  }

  end(): void {
    played = null;
  }

  start(prompt: AsyncIterable<SDKUserMessage>, options: Options): ClaudeCodeProcess {
    const process = new ClaudeCodeProcess(prompt, options, this);
    this.processes.push(process);
    return process;
  }
}

/** One process of it, as the Agent SDK hands it to T-Flow: with the methods that T-Flow calls. */
export class ClaudeCodeProcess implements AsyncIterable<SDKMessage> {
  /** What it was given to read, the oldest first. */
  readonly given: SDKUserMessage[] = [];
  /** How often T-Flow had it end the turn that ran. */
  interruptions = 0;
  /** How often it was asked how much of the plan is used. */
  askedOfPlan = 0;
  isClosed = false;
  private readonly untold: SDKMessage[] = [];
  private died: Error | null = null;
  private wake: () => void = () => {};

  constructor(
    prompt: AsyncIterable<SDKUserMessage>,
    readonly options: Options,
    private readonly code: ClaudeCode,
  ) {
    void this.read(prompt);
  }

  /** The session that it was started on: one to go on from, or a new one by this name. */
  get session(): { id: string; isNew: boolean } {
    const { resume, sessionId = '' } = this.options;
    return resume === undefined ? { id: sessionId, isNew: true } : { id: resume, isNew: false };
  }

  /** Whether T-Flow started it only to ask it something, and not to run an agent. */
  get isOnlyAsked(): boolean {
    return this.options.persistSession === false;
  }

  // What a scenario has it do

  tells(...messages: SDKMessage[]): void {
    this.untold.push(...messages);
    this.wake();
  }

  /** It ends by itself, once T-Flow has read all that it told. */
  dies(why: string): void {
    this.died = new Error(why);
    this.wake();
  }

  // What T-Flow asks of it

  async *[Symbol.asyncIterator](): AsyncGenerator<SDKMessage, void> {
    while (!this.isClosed) {
      const next = this.untold.shift();
      if (next) yield next;
      else if (this.died) throw this.died;
      else
        await new Promise<void>((resolve) => {
          this.wake = resolve;
        });
    }
  }

  async interrupt(): Promise<void> {
    this.interruptions += 1;
  }

  close(): void {
    this.isClosed = true;
    this.wake();
  }

  getContextUsage(): Promise<unknown> {
    return this.code.context();
  }

  usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET(): Promise<unknown> {
    this.askedOfPlan += 1;
    return this.code.plan();
  }

  private async read(prompt: AsyncIterable<SDKUserMessage>): Promise<void> {
    for await (const message of prompt) this.given.push(message);
  }
}
