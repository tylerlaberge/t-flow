import type { Handoff } from '@t-flow/contract';
import { FlowCourse } from '../flows/flow-course.js';
import type { WorkRecord } from './work-record.js';

/** How many agents run against the limit: what queued work says it waits for. */
export interface PlacesNow {
  running: number;
  limit: number;
}

/** The one line a piece of work says about what is happening to it now. */
export class LiveLine {
  constructor(
    private readonly work: WorkRecord,
    /** What was handed over for the open gate, if the work waits at one. */
    private readonly handoff: Handoff | null,
    private readonly places: PlacesNow,
  ) {}

  get text(): string | null {
    const { state } = this.work;
    switch (state) {
      case 'queued':
        return `Starts when an agent is free. ${this.places.running} of ${this.places.limit} are running.`;
      case 'working':
        return this.work.command ?? this.work.said;
      case 'waiting':
        return this.handoff ? (this.handoff.brief ?? this.handoff.title) : this.guidance;
      case 'asking':
        return this.work.question?.question ?? null;
      case 'paused':
        return 'You paused it. It holds no place until you resume it.';
      case 'interrupted':
        return this.work.command === null
          ? 'Was working when the server stopped. Resume it?'
          : `Was running ${this.work.command} when the server stopped. Run it again?`;
      case 'failed':
        return this.work.failure;
      case 'done':
        return null;
      default: {
        const unknown: never = state;
        return unknown;
      }
    }
  }

  /** What the human is to do at a step of their own with nothing handed over. */
  private get guidance(): string | null {
    if (this.work.position === null) return null;
    return new FlowCourse(this.work.flow).at(this.work.position).step.guidance || null;
  }
}
