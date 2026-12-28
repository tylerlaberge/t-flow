import { type Options, type Query, query, type SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import type { ContextUsage } from '@t-flow/contract';
import { z } from 'zod';
import type { OfferedModel } from './model-list.js';
import { type Delivery, UserInput } from './user-input.js';

/** What Claude Code says of the account it would call the model with. */
const Account = z.object({
  email: z.string().optional(),
  subscriptionType: z.string().optional(),
  tokenSource: z.string().optional(),
  apiKeySource: z.string().optional(),
  apiProvider: z.string().optional(),
});

/** The models Claude Code says it offers that account. */
const Offered = z.array(
  z.object({
    value: z.string(),
    resolvedModel: z.string().optional(),
    displayName: z.string(),
    description: z.string(),
  }),
);

/** How full Claude Code says the session's context is. */
const Filled = z.object({
  totalTokens: z.number().nonnegative(),
  maxTokens: z.number().positive(),
});

/** Whether Claude Code has a way to call the model here, and under which plan if it says. */
export interface SignIn {
  signedIn: boolean;
  plan: string | null;
}

/** The most of what the process prints for itself that is kept, to say why it ended. */
const MOST_PRINTED_CHARACTERS = 2_000;

/**
 * One running Claude Code process and the conversation with it: the one place a `query` of the
 * Agent SDK is made and held. Messages go in through its input, everything the process tells
 * comes out as its messages, and it can be cut short or ended.
 */
export class ClaudeConversation {
  private readonly input = new UserInput();
  private readonly running: Query;
  private printedLast = '';

  constructor(options: Options) {
    this.running = query({
      prompt: this.input,
      options: { ...options, stderr: (printed) => this.keep(printed) },
    });
  }

  /** Everything the process tells, in order, until it ends. Throws if it ends badly. */
  get messages(): AsyncIterable<SDKMessage> {
    return this.running;
  }

  /** The last of what the process printed for itself: its own words on why it ended. */
  get printed(): string {
    return this.printedLast;
  }

  /**
   * Whether Claude Code is signed in, asked of the process itself with no call to the model. A
   * cloud provider signs in its own way, outside Claude Code: it is taken to be signed in.
   */
  async signIn(): Promise<SignIn> {
    const { account } = await this.running.initializationResult();
    const { email, subscriptionType, tokenSource, apiKeySource, apiProvider } =
      Account.parse(account);
    const elsewhere = apiProvider !== undefined && apiProvider !== 'firstParty';
    const here =
      email !== undefined || apiKeySource !== undefined || (tokenSource ?? 'none') !== 'none';
    return { signedIn: elsewhere || here, plan: subscriptionType ?? null };
  }

  /** The models Claude Code offers the account, asked of the process with no call to the model. */
  async models(): Promise<OfferedModel[]> {
    return Offered.parse(await this.running.supportedModels());
  }

  /** How full the session's context is, from its last response and with no call to the model. */
  async context(): Promise<ContextUsage> {
    const answer = await this.running.getContextUsage({ detail: 'summary' });
    const { totalTokens, maxTokens } = Filled.parse(answer);
    return { tokens: totalTokens, window: maxTokens };
  }

  /**
   * How much of the account's plan is used, with no call to the model. The Agent SDK promises
   * neither this method nor the shape of its answer: see `PlanLimits`.
   */
  async planUsage(): Promise<unknown> {
    return this.running.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({
      skipBehaviors: true,
    });
  }

  /** Gives the agent a message to read. */
  tell(id: string, text: string, delivery: Delivery): void {
    this.input.put(id, text, delivery);
  }

  /** Stops the turn that is running. The conversation stays open for what comes next. */
  async interrupt(): Promise<void> {
    await this.running.interrupt();
  }

  /** Ends the process. Claude Code saves what it must to go on from here later. */
  end(): void {
    this.input.close();
    this.running.close();
  }

  private keep(printed: string): void {
    this.printedLast = `${this.printedLast}${printed}`.slice(-MOST_PRINTED_CHARACTERS);
  }
}
