import type { Actor, QuestionKind, StepProgress, Work } from '@t-flow/contract';
import { FlowShape, type StepInFlow } from '../flows/flow-shape';
import type { Hold } from '../repositories/repositories-store';
import { timeOf } from '../time/spans';
import { STANDINGS, type Standing } from './work-standing';

/** Where a piece of work came from, as a row says it: `#412`, or `described`. */
export interface SourceRef {
  icon: 'issue' | 'message';
  text: string;
}

export type Tone = 'agent' | 'you' | 'fail' | 'held' | 'done';

/** Whose turn it is, as a small tag. */
export interface Turn {
  label: string;
  tone: 'agent' | 'you' | 'fail' | 'none';
}

/** What the human is asked to do about a question, by its kind. */
const ANSWERING: Record<QuestionKind, { todo: string; label: string }> = {
  question: { todo: 'Answer a question', label: 'Question' },
  permission: { todo: 'Allow or deny a command', label: 'Permission' },
  reply: { todo: 'Reply to the agent', label: 'Reply' },
};

/**
 * One piece of work, read at one moment. It answers what every screen asks of a piece of work:
 * where it stands in its own flow, whose turn it is, what the human would have to do, and how
 * long things have taken. The board's rows, the rail, the list of what waits and the header of
 * the work all say the same things because they all ask here.
 */
export class WorkReading {
  /** The work's own flow, read for its shape. */
  readonly shape: FlowShape;

  constructor(
    readonly work: Work,
    readonly now: number,
    /** What keeps anything from happening to it. `null`: nothing does. */
    readonly hold: Hold | null = null,
  ) {
    this.shape = new FlowShape(work.flow);
  }

  get id(): string {
    return this.work.id;
  }

  get standing(): Standing {
    return STANDINGS[this.work.state];
  }

  get isDone(): boolean {
    return this.work.state === 'done';
  }

  /** True for work that would go on, or wait on the human, if its repository let it. */
  get isOnHold(): boolean {
    return this.hold !== null && !this.isDone;
  }

  /** The step the work is at, as its flow defines it. `null` once the work is done. */
  get place(): StepInFlow | null {
    const { stage, step } = this.work;
    return stage === null || step === null ? null : this.shape.find(stage, step);
  }

  /** The progress of the step the work is at. */
  get currentStep(): StepProgress | null {
    const { stage, step } = this.work;
    return this.work.steps.find((each) => each.stage === stage && each.step === step) ?? null;
  }

  /** Who does the step the work is at. Finished work is drawn as the human's: they closed it. */
  get doer(): Actor {
    return this.currentStep?.by ?? 'human';
  }

  /** True at a gate with something to judge: the agent handed its step over. */
  get hasHandoffToJudge(): boolean {
    return this.work.state === 'waiting' && this.work.handoff !== null;
  }

  /** True at a step that is the human's alone: nothing was handed over, there is one thing to do. */
  get isHumansOwnStep(): boolean {
    return this.work.state === 'waiting' && this.work.handoff === null;
  }

  /** Whose work it is now, as a color: the agent's, the human's, failed, held back, or over. */
  get tone(): Tone {
    if (this.isOnHold) return 'held';
    if (this.work.state === 'failed') return 'fail';
    if (this.work.state === 'done') return 'done';
    if (this.work.needsYou) return 'you';
    return this.work.state === 'working' ? 'agent' : 'held';
  }

  /** The tag that says whose turn it is: Agent, You, Failed, Queued, Paused, Done. */
  get turn(): Turn {
    if (this.isOnHold) return { label: 'On hold', tone: 'none' };
    switch (this.work.state) {
      case 'failed':
        return { label: 'Failed', tone: 'fail' };
      case 'working':
        return { label: 'Agent', tone: 'agent' };
      case 'waiting':
      case 'asking':
        return { label: 'You', tone: 'you' };
      case 'interrupted':
        return this.work.needsYou
          ? { label: 'You', tone: 'you' }
          : { label: 'Interrupted', tone: 'none' };
      case 'queued':
        return { label: 'Queued', tone: 'none' };
      case 'paused':
        return { label: 'Paused', tone: 'none' };
      case 'done':
        return { label: 'Done', tone: 'none' };
      default:
        return this.work.state satisfies never;
    }
  }

  /** The kind of the open question, when the agent asks. */
  get asking(): QuestionKind | null {
    return this.work.state === 'asking' ? (this.work.question?.kind ?? 'question') : null;
  }

  /** What waits on the human, as a thing to do: "Review the tests", "Answer a question". */
  get todo(): string {
    const step = this.work.step ?? '';
    switch (this.work.state) {
      case 'failed':
        return `Failed · ${step}`;
      case 'interrupted':
        return `Interrupted · ${step}`;
      case 'asking':
        return ANSWERING[this.asking ?? 'question'].todo;
      case 'queued':
      case 'working':
      case 'waiting':
      case 'paused':
      case 'done':
        return step;
      default:
        return this.work.state satisfies never;
    }
  }

  /** The step the work is at, as a row names it: "Implement", "Question · Implement". */
  get stepLine(): string {
    const step = this.work.step ?? '';
    if (this.asking) return `${ANSWERING[this.asking].label} · ${step}`;
    return this.work.state === 'interrupted' ? `Interrupted · ${step}` : step;
  }

  /** The stage and step, as a marker and a heading name them: "Develop · Implement". */
  get stageAndStep(): string {
    return `${this.work.stage ?? ''} · ${this.work.step ?? ''}`;
  }

  get source(): SourceRef {
    const { source } = this.work;
    switch (source.kind) {
      case 'issue':
        return { icon: 'issue', text: `#${source.number}` };
      case 'described':
        return { icon: 'message', text: 'described' };
      default:
        return source satisfies never;
    }
  }

  /** `Cycle 2`, from the second cycle on. */
  get cycleChip(): string | null {
    return this.work.cycle > 1 ? `Cycle ${this.work.cycle}` : null;
  }

  /** How often changes were requested, and where last: "changes requested once, at Approve the code". */
  get changesRequested(): string | null {
    const { cycle, sentBack } = this.work;
    if (cycle < 2) return null;
    const times = cycle === 2 ? 'once' : cycle === 3 ? 'twice' : `${cycle - 1} times`;
    if (!sentBack) return `changes requested ${times}`;
    return `changes requested ${times}, ${cycle === 2 ? 'at' : 'last at'} ${sentBack.from}`;
  }

  // How long

  /** How long the human's turn has lasted. `null`: it is not their turn. */
  get waitedFor(): number | null {
    const since = this.work.needsYouSince;
    return since === null ? null : this.now - timeOf(since);
  }

  /** How long the work has been in the step it is at. */
  get inStepFor(): number | null {
    const started = this.currentStep?.startedAt ?? null;
    return started === null ? null : this.now - timeOf(started);
  }

  /** How long since the work was added, up to its end once it is done. */
  get runningFor(): number {
    const end = this.work.doneAt === null ? this.now : timeOf(this.work.doneAt);
    return end - timeOf(this.work.addedAt);
  }
}
