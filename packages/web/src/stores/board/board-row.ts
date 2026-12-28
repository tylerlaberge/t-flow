import type { Work } from '@t-flow/contract';
import { type ModelNames, ModelReading } from '../models/model-reading';
import type { Hold } from '../repositories/repositories-store';
import { addressOfWork } from '../router/route';
import { spell, stopwatch, timeOf, timeOfDay } from '../time/spans';
import type { Timeline } from '../timeline/timeline';
import { WorkTimeline } from '../timeline/work-timeline';
import type { Tone, Turn, WorkReading } from '../works/work-reading';

/** What the human can do from a row without opening the work. */
export type RowDeed = 'retry' | 'resume' | 'start-now';

/** The control at the end of a row. */
export type RowAction =
  /** A link that opens the work where the human is needed. */
  | { kind: 'open'; label: 'Review' | 'Answer' | 'Mark done'; icon: 'check' | null }
  /** A button that acts on the work from the row. */
  | {
      kind: 'deed';
      label: string;
      deed: RowDeed;
      icon: 'refresh' | 'play' | null;
      /** `primary` is the human's move, `plain` a quiet button, `quiet` one shown only on hover. */
      weight: 'primary' | 'plain' | 'quiet';
    }
  /** The work waits for the human to trust its repository. */
  | { kind: 'trust' }
  /** The quiet button shown on hover while the agent works: message it. */
  | { kind: 'message' }
  | { kind: 'none' };

/** The live line under a row's step, and how it is toned. */
export interface LiveLine {
  text: string;
  /** The whole of it for a pointer resting on it, where a row may be too narrow for what matters. */
  inFull: string | null;
  tone: '' | 'is-you' | 'is-fail' | 'is-quiet';
}

/**
 * One row of the board: a piece of work that reads, left to right, as a sentence. Its mark,
 * where it came from, its timeline, whose turn it is, what is happening, how long, and what
 * the human can do about it.
 */
export class BoardRow {
  constructor(
    readonly reading: WorkReading,
    private readonly models: ModelNames,
  ) {}

  private get work(): Work {
    return this.reading.work;
  }

  private get hold(): Hold | null {
    return this.reading.isOnHold ? this.reading.hold : null;
  }

  get id(): string {
    return this.work.id;
  }

  get title(): string {
    return this.work.title;
  }

  get href(): string {
    return addressOfWork(this.work.id);
  }

  /** The id of the repository the work is in. */
  get repository(): string {
    return this.work.repository;
  }

  get tone(): Tone {
    return this.reading.tone;
  }

  get turn(): Turn {
    return this.reading.turn;
  }

  get timeline(): Timeline {
    return new WorkTimeline(this.reading).build();
  }

  get stepLine(): string {
    return this.reading.stepLine;
  }

  /** The model its agent runs with, or will: `Opus 5.6`. */
  get model(): string | null {
    return new ModelReading(this.work, this.models).name;
  }

  /** True once the work was picked up again after the server stopped, while it is still going. */
  get wasResumed(): boolean {
    return this.work.resumed && !this.reading.isDone;
  }

  get live(): LiveLine | null {
    if (this.hold) {
      const { inWords } = this.hold;
      return { text: inWords, inFull: inWords, tone: 'is-quiet' };
    }
    const text = this.work.live;
    if (text === null) return null;
    switch (this.tone) {
      case 'fail':
        return { text, inFull: null, tone: 'is-fail' };
      case 'you':
        return { text, inFull: null, tone: 'is-you' };
      case 'held':
        return { text, inFull: null, tone: 'is-quiet' };
      case 'agent':
      case 'done':
        return { text, inFull: null, tone: '' };
      default:
        return this.tone satisfies never;
    }
  }

  /** How long the work has run in all: `52m`. Queued work has not run: it says when it was added. */
  get age(): { text: string; inWords: string; isRunning: boolean } {
    const span = spell(this.reading.runningFor);
    return this.work.state === 'queued'
      ? { text: `added ${span} ago`, inWords: `Added ${span} ago`, isRunning: false }
      : { text: span, inWords: `Running for ${span} in all`, isRunning: true };
  }

  /** The clock at the right of a row, and the word under it. */
  get clock(): { value: string; label: string } {
    if (this.hold) return { value: '–', label: 'on hold' };
    const waited = stopwatch(this.reading.waitedFor ?? 0);
    const inStep = stopwatch(this.reading.inStepFor ?? 0);
    switch (this.work.state) {
      case 'working':
        return { value: inStep, label: 'in step' };
      case 'waiting':
      case 'interrupted':
        return { value: waited, label: 'waiting' };
      case 'asking':
        return { value: waited, label: 'asking' };
      case 'failed':
        return { value: waited, label: 'stopped' };
      case 'paused':
        return { value: inStep, label: 'paused' };
      case 'queued':
        return { value: `#${this.work.queuePosition ?? 1}`, label: 'in queue' };
      case 'done':
        return { value: spell(this.reading.runningFor), label: '' };
      default:
        return this.work.state satisfies never;
    }
  }

  /** What the row's Pause button is for. `null`: there is no agent at the work, nor is one to come. */
  get pauses(): 'the agent' | 'the work' | null {
    if (this.hold) return null;
    switch (this.work.state) {
      case 'working':
      case 'asking':
        return 'the agent';
      case 'queued':
        return 'the work';
      default:
        return null;
    }
  }

  get action(): RowAction {
    if (this.hold) return { kind: this.hold.why === 'not-trusted' ? 'trust' : 'none' };
    switch (this.work.state) {
      case 'waiting':
        return this.reading.hasHandoffToJudge
          ? { kind: 'open', label: 'Review', icon: null }
          : { kind: 'open', label: 'Mark done', icon: 'check' };
      case 'asking':
        return { kind: 'open', label: 'Answer', icon: null };
      case 'failed':
        return { kind: 'deed', label: 'Retry', deed: 'retry', icon: 'refresh', weight: 'primary' };
      case 'interrupted':
        return { kind: 'deed', label: 'Resume', deed: 'resume', icon: null, weight: 'primary' };
      case 'paused':
        return { kind: 'deed', label: 'Resume', deed: 'resume', icon: 'play', weight: 'plain' };
      case 'queued':
        return { kind: 'deed', label: 'Start now', deed: 'start-now', icon: null, weight: 'quiet' };
      case 'working':
        return { kind: 'message' };
      case 'done':
        return { kind: 'none' };
      default:
        return this.work.state satisfies never;
    }
  }

  /** For a finished row: when it ended and in how many cycles, `11:48 · 1 cycle`. */
  get ending(): string {
    const cycles = this.work.cycle === 1 ? '1 cycle' : `${this.work.cycle} cycles`;
    return this.work.doneAt === null
      ? cycles
      : `${timeOfDay(timeOf(this.work.doneAt))} · ${cycles}`;
  }

  /** For a finished row: its pull request, in a few words. */
  get pullRequest(): { text: string; href: string } | null {
    const pullRequest = this.work.pullRequest;
    if (!pullRequest) return null;
    return { text: `PR #${pullRequest.number} ${pullRequest.state}`, href: pullRequest.url };
  }
}
