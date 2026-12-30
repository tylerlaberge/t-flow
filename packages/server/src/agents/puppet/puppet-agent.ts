import type { Attachment } from '@t-flow/contract';
import { Refusal } from '../../errors/refusal.js';
import type { IdGenerator } from '../../system/id-generator.js';
import { type AgentAssignment, type AgentListener, AgentSession } from '../agent-runtime.js';
import type { PuppetAct } from './puppet-act.js';
import type { PuppetShell } from './puppet-shell.js';

/** What an act gives back to the test that asked for it. */
export type PuppetActResult =
  { entry: string } | { attachment: Attachment } | Record<string, never>;

/**
 * An agent with a test holding its strings. It does nothing by itself: each act is something
 * Claude would do unasked. Like Claude it acts only in its turn, which begins when T-Flow tells
 * it something and ends when it hands over, asks, stops or fails, or when T-Flow cuts it short. Its
 * subagents go on after its turn, until T-Flow cuts them short with it.
 */
export class PuppetAgent extends AgentSession {
  readonly reference: string;
  private inTurn = false;
  private hasNamedItsModel = false;
  /** Every tool call since T-Flow last cut it short, and whether a subagent made it. */
  private readonly calls = new Map<string, { bySubagent: boolean }>();

  constructor(
    private readonly assignment: Pick<AgentAssignment, 'work' | 'introduction'>,
    /** The id of the model it says it runs with, as it begins its first turn. */
    private readonly model: string,
    private readonly shell: PuppetShell,
    private readonly listener: AgentListener,
    private readonly ids: IdGenerator,
    /** Called when the agent is ended, so that its runtime forgets it. */
    private readonly onStop: () => void,
  ) {
    super();
    this.reference = `puppet:${assignment.work}`;
  }

  instruct(): Promise<void> {
    return this.beginTurn();
  }

  tell(): Promise<void> {
    return this.beginTurn();
  }

  answer(): Promise<void> {
    return this.beginTurn();
  }

  async interrupt(): Promise<void> {
    this.inTurn = false;
    this.calls.clear();
  }

  async stop(): Promise<void> {
    this.inTurn = false;
    this.calls.clear();
    this.onStop();
  }

  /** Does one thing a test asks of it, as Claude would report doing it. */
  async perform(act: PuppetAct): Promise<PuppetActResult> {
    if (act.act === 'go-on') {
      this.inTurn = true;
      await this.listener.wentOn();
      return {};
    }
    if (!this.inTurn && !this.isOfASubagent(act)) {
      throw new Refusal('not_working', 'This agent is not working: it acts only in its turn.');
    }
    switch (act.act) {
      case 'say':
        await this.listener.said(act.text);
        return {};
      case 'think':
        await this.listener.thought(act.seconds, act.text ?? null);
        return {};
      case 'start-tool': {
        const call = this.ids.next();
        this.calls.set(call, { bySubagent: act.parent !== undefined });
        await this.listener.toolStarted({
          call,
          tool: act.tool,
          title: act.title,
          parent: act.parent ?? null,
        });
        return { entry: call };
      }
      case 'finish-tool':
        await this.listener.toolFinished({
          call: act.entry,
          result: act.result ?? null,
          output: act.output ?? null,
          diff: act.diff ?? null,
          failed: act.failed ?? false,
        });
        return {};
      case 'cut-off-tool':
        await this.listener.toolCutOff(act.entry);
        return {};
      case 'todos':
        await this.listener.planned(act.items);
        return {};
      case 'hand-over':
        await this.endingTheTurn(() =>
          this.listener.handedOver({
            title: act.title,
            brief: act.brief ?? null,
            summary: act.summary ?? '',
            links: act.links ?? [],
            attachments: act.attachments ?? [],
          }),
        );
        return {};
      case 'name-work':
        await this.listener.named(act.title);
        return {};
      case 'attach':
        return {
          attachment: await this.listener.attached({
            path: act.path,
            caption: act.caption ?? null,
          }),
        };
      case 'ask':
        await this.endingTheTurn(() =>
          this.listener.asked({
            kind: 'question',
            question: act.question,
            detail: act.detail ?? null,
            options: this.optionsOf(act.options),
          }),
        );
        return {};
      case 'ask-permission':
        await this.endingTheTurn(() =>
          this.listener.asked({
            kind: 'permission',
            question: `${act.tool} ${act.title}`,
            detail: null,
            options: this.optionsOf(act.options),
            call: act.call,
          }),
        );
        return {};
      case 'run-with':
        await this.listener.runsWith(act.model);
        return {};
      case 'shell':
        await this.shell.start(act.command);
        return {};
      case 'stop':
        await this.endingTheTurn(() => this.listener.stopped());
        return {};
      case 'wait':
        this.inTurn = false;
        return {};
      case 'fail':
        await this.endingTheTurn(() => this.listener.failed(act.message));
        return {};
      case 'start-over':
        await this.listener.startedOver(this.assignment.introduction.text);
        return {};
      case 'reach-limit':
        await this.endingTheTurn(() =>
          this.listener.reachedLimit(act.limit ?? { which: null, resetsAt: null }),
        );
        return {};
      case 'usage':
        await this.listener.used({
          inputTokens: act.inputTokens,
          outputTokens: act.outputTokens,
          costUsd: act.costUsd,
        });
        return {};
      case 'context':
        await this.listener.fillsContext({ tokens: act.tokens, window: act.window });
        return {};
      default: {
        const unknown: never = act;
        return unknown;
      }
    }
  }

  /** Whether this is something that a subagent does, which needs no turn of its agent's. */
  private isOfASubagent(act: PuppetAct): boolean {
    if (act.act === 'start-tool') return act.parent !== undefined && this.calls.has(act.parent);
    if (act.act !== 'finish-tool' && act.act !== 'cut-off-tool') return false;
    return this.calls.get(act.entry)?.bySubagent === true;
  }

  private async beginTurn(): Promise<void> {
    this.inTurn = true;
    if (this.hasNamedItsModel) return;
    this.hasNamedItsModel = true;
    await this.listener.runsWith(this.model);
  }

  /**
   * Reports something that ends the agent's turn. The turn is over before T-Flow hears of it,
   * since T-Flow may answer by telling the agent its next step, which begins the next turn. A
   * report that T-Flow refuses ends nothing.
   */
  private async endingTheTurn(report: () => Promise<unknown>): Promise<void> {
    this.inTurn = false;
    try {
      await report();
    } catch (error) {
      this.inTurn = true;
      throw error;
    }
  }

  private optionsOf(labels: readonly string[] = []) {
    return labels.map((label) => ({ label, description: null }));
  }
}
