import type { CanUseTool, PermissionMode, PermissionResult } from '@anthropic-ai/claude-agent-sdk';
import type { Answer, AskedCall, Question } from '@t-flow/contract';
import { z } from 'zod';
import { Refusal } from '../../errors/refusal.js';
import type { Permissions as PermissionsSetting } from '../../settings/settings.js';
import type { AgentListener, KeptQuestion, QuestionDraft } from '../agent-runtime.js';
import { identityOf } from './call-identity.js';
import type { ReportLine } from './report-line.js';
import { TFlowTools } from './t-flow-tools.js';
import type { ToolLines } from './tool-lines.js';
import type { WorktreeBounds } from './worktree-bounds.js';

const ALLOW_ONCE = 'Allow once';
const DENY = 'Deny';

/** The questions the model asks the human with its own question tool. */
const Questions = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.object({ label: z.string(), description: z.string().optional() })),
    }),
  ),
});

/** Claude Code's own permission mode under each of T-Flow's settings. */
const MODE: Record<PermissionsSetting, PermissionMode> = {
  // Claude Code's own check of each call decides, and asks only where it cannot.
  auto: 'auto',
  // Claude Code asks for everything that changes something, and T-Flow passes each ask on.
  ask: 'default',
  // The same, but T-Flow itself lets file edits in the worktree through: see `decide`.
  'accept-edits': 'default',
  bypass: 'bypassPermissions',
};

/** Why Claude Code asks about a call, as far as it says. */
type WhyAsked = Pick<AskedCall, 'reason' | 'blockedPath'>;

/** What the human answered, or `null` when the wait was cut short before they did. */
type Answered = Answer | null;

/** What came of asking the human. `refused`: T-Flow did not put the question to them, and why. */
interface Asked {
  answer: Answered;
  refused?: string;
}

/**
 * Decides whether a tool call of a Claude agent may run. T-Flow's own tools always may. A
 * question the model asks the human is passed on, and answered with what they pick. Any other
 * call that Claude Code does not let through by itself is either let through by T-Flow's
 * setting, or put to the human as a permission to allow once or deny.
 *
 * Under `auto` Claude Code checks each call itself and lets through what is safe, so the only
 * calls that come here are the ones its check could not decide: those go to the human.
 *
 * Under `accept-edits` Claude Code's own mode of that name is not used: it also lets shell
 * commands through when they write inside the worktree, and T-Flow asks before every command
 * that changes something.
 */
export class Permissions {
  /** Whoever waits for the human's answer to an open question, by the question's id. */
  private readonly waiting = new Map<string, (answer: Answered) => void>();
  /** The identity of each call the human allowed when nobody waited any more: it may run once. */
  private readonly allowedOnce = new Set<string>();
  /** One question is open at a time: each ask goes after the one before it is answered. */
  private lastAsk: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly setting: PermissionsSetting,
    private readonly tools: ToolLines,
    /** Which files are the work's own, to edit unasked under `accept-edits`. */
    private readonly bounds: WorktreeBounds,
    private readonly listener: AgentListener,
    private readonly line: ReportLine,
  ) {}

  /** The mode Claude Code itself runs in. */
  get mode(): PermissionMode {
    return MODE[this.setting];
  }

  /** True when Claude Code's own check decides, and a person answers for what it cannot check. */
  get leavesItToAutoMode(): boolean {
    return this.setting === 'auto';
  }

  /** What Claude Code calls for every tool call it does not decide by itself. */
  readonly decide: CanUseTool = async (tool, input, asked) => {
    const { toolUseID, signal, decisionReason, blockedPath } = asked;
    if (TFlowTools.owns(tool)) return { behavior: 'allow', updatedInput: input };
    if (tool === 'AskUserQuestion') return this.putQuestions(input, toolUseID, signal);
    if ((await this.isAnAcceptedEdit(tool, input)) || this.wasAllowedOnce(tool, input)) {
      return { behavior: 'allow', updatedInput: input };
    }
    const why = { reason: decisionReason?.trim() || null, blockedPath: blockedPath || null };
    const answered = await this.ask(this.permissionFor(tool, input, why), toolUseID, signal);
    return this.decidedBy(answered, input);
  };

  /** True under `accept-edits` for a file tool's change to a file of the work's own. */
  private async isAnAcceptedEdit(tool: string, input: unknown): Promise<boolean> {
    if (this.setting !== 'accept-edits') return false;
    const file = this.tools.fileChangedBy(tool, input);
    return file !== null && this.bounds.holds(file);
  }

  /** Gives the human's answer to whoever waits for it. False: nobody does, as after a restart. */
  answer(question: KeptQuestion, answer: Answer): boolean {
    const waiting = this.waiting.get(question.id);
    if (waiting) {
      waiting(answer);
      return true;
    }
    if (question.reference !== undefined && this.allows(answer))
      this.allowedOnce.add(question.reference);
    return false;
  }

  /** True once for the very call the human allowed, and for no other that only looks like it. */
  private wasAllowedOnce(tool: string, input: unknown): boolean {
    return this.allowedOnce.delete(identityOf(tool, input));
  }

  /** True for the answer that lets a call run. Anything else, the human's own words too, denies it. */
  allows(answer: Answer): boolean {
    return 'option' in answer && answer.option === ALLOW_ONCE;
  }

  /** The question a person decides a call by: everything the call would do, and why it is asked. */
  private permissionFor(tool: string, input: unknown, why: WhyAsked): QuestionDraft {
    const { call, purpose, ...untold } = this.tools.askOf(tool, input);
    return {
      kind: 'permission',
      question: call,
      detail: purpose,
      options: [ALLOW_ONCE, DENY].map((label) => ({ label, description: null })),
      call: { ...untold, ...why },
      reference: identityOf(tool, input),
    };
  }

  private decidedBy(asked: Asked, input: Record<string, unknown>): PermissionResult {
    if (asked.refused !== undefined) return { behavior: 'deny', message: asked.refused };
    if (asked.answer === null)
      return { behavior: 'deny', message: 'The human stopped you before answering.' };
    if (this.allows(asked.answer)) return { behavior: 'allow', updatedInput: input };
    const instead = 'text' in asked.answer ? ` They said: ${asked.answer.text}` : '';
    return { behavior: 'deny', message: `The human did not allow this.${instead}` };
  }

  /** Puts each of the model's questions to the human in turn, and answers the tool with their picks. */
  private async putQuestions(
    input: Record<string, unknown>,
    toolUse: string,
    signal: AbortSignal,
  ): Promise<PermissionResult> {
    const { questions } = Questions.parse(input);
    const answers: Record<string, string> = {};
    for (const { question, options } of questions) {
      const draft: QuestionDraft = {
        kind: 'question',
        question,
        detail: null,
        options: options.map(({ label, description }) => ({
          label,
          description: description ?? null,
        })),
      };
      const asked = await this.ask(draft, toolUse, signal);
      if (asked.refused !== undefined) return { behavior: 'deny', message: asked.refused };
      if (asked.answer === null)
        return { behavior: 'deny', message: 'The human stopped you before answering.' };
      answers[question] = 'option' in asked.answer ? asked.answer.option : asked.answer.text;
    }
    return { behavior: 'allow', updatedInput: { ...input, answers } };
  }

  /**
   * Asks the human one thing and waits for the answer, however long they take. T-Flow may refuse
   * the question, when the work is not the agent's to ask about just now: then the agent is told.
   */
  private ask(draft: QuestionDraft, toolUse: string, signal: AbortSignal): Promise<Asked> {
    const asking = this.lastAsk.then(async () => {
      if (signal.aborted) return { answer: null };
      let question: Question;
      try {
        question = await this.line.addAfter(toolUse, () => this.listener.asked(draft));
      } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        return { answer: null, refused: `You cannot ask the human now: ${error.message}` };
      }
      const answer = await new Promise<Answered>((resolve) => {
        this.waiting.set(question.id, resolve);
        signal.addEventListener('abort', () => resolve(null), { once: true });
      });
      this.waiting.delete(question.id);
      return { answer };
    });
    this.lastAsk = asking.catch(() => undefined);
    return asking;
  }
}
