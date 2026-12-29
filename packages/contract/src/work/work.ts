import type { Actor, Flow } from '../flows/flow.js';
import type { WorkModel } from '../models/model.js';
import type { Handoff } from './handoff.js';
import type { HeavyCommand } from './heavy-command.js';
import type { Question } from './question.js';
import type { WorkLink } from './work-link.js';

/**
 * Where a piece of work stands.
 * - `queued`: waits for a free agent.
 * - `working`: its agent is working on a step.
 * - `waiting`: a human's step is open: a gate.
 * - `asking`: its agent asked a question, needs a permission, or stopped and waits for a reply.
 * - `paused`: the human paused it.
 * - `interrupted`: the server stopped while its agent ran a command, and it waits to be resumed.
 * - `failed`: its agent stopped with an error.
 * - `done`: its last step is complete.
 */
export type WorkState =
  'queued' | 'working' | 'waiting' | 'asking' | 'paused' | 'interrupted' | 'failed' | 'done';

export type StepState = 'not-started' | WorkState;

/** One step of the work's flow, in the current cycle. */
export interface StepProgress {
  stage: string;
  step: string;
  by: Actor;
  state: StepState;
  /** When the step began in this cycle, as an ISO 8601 time. `null`: not started. */
  startedAt: string | null;
  /** When it was completed in this cycle. `null`: not done. */
  endedAt: string | null;
}

/** What work came from: the human's own words, or a link, which is then the first of its links. */
export type WorkSource = { kind: 'described' } | { kind: 'link'; url: string };

/** The last request for changes: the gate it was made at and the stage it returned to. */
export interface SentBack {
  from: string;
  to: string;
  inCycle: number;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
}

/** How full an agent's context is. */
export interface ContextUsage {
  /** The tokens in it now. */
  tokens: number;
  /** How many it can hold. */
  window: number;
}

export interface Work {
  id: string;
  /** The repository it is in, by the id T-Flow has for it: `switchyard`. */
  repository: string;
  /** Work that came from a link has the link's name for one, until its agent has read it and named the work. */
  title: string;
  /** The work in the human's words. Empty for work that came from a link: what it leads to says it. */
  description: string;
  /** What the human added for the agent when adding the work. */
  note: string | null;
  source: WorkSource;
  /** Everything it is linked to, the first linked first: any number of tickets, changes and pages. */
  links: WorkLink[];
  /** The flow as it was when the work was added. */
  flow: Flow;
  state: WorkState;
  /**
   * True when the next move is the human's: a gate, a question, a failure, an interrupted command.
   * Not while the work is on hold, since its repository is not there or is not trusted.
   */
  needsYou: boolean;
  /** When the human's turn began, as an ISO 8601 time. `null` while `needsYou` is false. */
  needsYouSince: string | null;
  /** When the work was added. */
  addedAt: string;
  /** When its last step was completed. `null` until the work is done. */
  doneAt: string | null;
  /** 1 at first. Each request for changes starts the next. */
  cycle: number;
  /** The name of the current stage and step. Both `null` once the work is done. */
  stage: string | null;
  step: string | null;
  steps: StepProgress[];
  sentBack: SentBack | null;
  /** One line on what is happening now. */
  live: string | null;
  /** 1 for the next to start. `null` when not queued. */
  queuePosition: number | null;
  /** True once the work was picked up again after the server stopped. */
  resumed: boolean;
  failure: string | null;
  /** The open question, when the work is `asking`. */
  question: Question | null;
  /** What the agent handed over for the open gate, when the work is `waiting` on one. */
  handoff: Handoff | null;
  branch: string;
  /** `null` once the work is done or removed. */
  worktree: string | null;
  /** How many files are attached. */
  attachments: number;
  model: WorkModel;
  usage: Usage;
  /** How full the agent's context is. `null` until the agent has said it. */
  context: ContextUsage | null;
  /** The heavy commands its agent has started, which run or wait for their turn. */
  heavy: HeavyCommand[];
}
