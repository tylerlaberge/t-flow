import type { Actor } from '@t-flow/contract';
import { addressOfWork } from '../router/route';
import { stopwatch } from '../time/spans';
import type { Tone, WorkReading } from '../works/work-reading';

/** The class of a bar of the small timeline, by whose work the current stage is. */
const BAR_OF_TONE: Record<Tone, string> = {
  you: 'is-you',
  fail: 'is-failed',
  agent: 'is-agent',
  held: 'is-held',
  done: 'is-done',
};

/** One piece of work in the rail: the board's row, folded to two lines. */
export class RailItem {
  constructor(
    private readonly reading: WorkReading,
    private readonly openId: string,
  ) {}

  get id(): string {
    return this.reading.id;
  }

  get title(): string {
    return this.reading.work.title;
  }

  get href(): string {
    return addressOfWork(this.id);
  }

  /** True for the work that is open beside the rail. */
  get isOpen(): boolean {
    return this.id === this.openId;
  }

  /** The class that tones the item: amber when it waits on the human, red when it failed. */
  get toneClass(): string {
    if (this.reading.tone === 'you') return 'is-you';
    return this.reading.tone === 'fail' ? 'is-fail' : '';
  }

  get doer(): Actor {
    return this.reading.doer;
  }

  get nodeClass(): string {
    return this.reading.standing.nodeClass;
  }

  /** The second line: what waits, or the step the agent is on. */
  get sub(): string {
    const { work } = this.reading;
    if (this.reading.isOnHold) return `On hold · ${work.step}`;
    const cycle = work.cycle > 1 ? ` · cycle ${work.cycle}` : '';
    switch (work.state) {
      case 'queued':
        return work.queuePosition === 1
          ? 'Queued · next in line'
          : `Queued · #${work.queuePosition}`;
      case 'paused':
        return `Paused · ${work.step}`;
      case 'working':
        return `${work.step}${cycle}`;
      case 'waiting':
      case 'asking':
      case 'failed':
      case 'interrupted':
      case 'done':
        return this.reading.todo;
      default:
        return work.state satisfies never;
    }
  }

  get clock(): string {
    const { work } = this.reading;
    if (this.reading.isOnHold) return '';
    if (work.state === 'queued') return `#${work.queuePosition ?? 1}`;
    const span = work.needsYou ? this.reading.waitedFor : this.reading.inStepFor;
    return span === null ? '' : stopwatch(span);
  }

  /** One bar per stage of the work's own flow: done, current, or still to come. */
  get bars(): string[] {
    const { work } = this.reading;
    return work.flow.stages.map((stage) => {
      if (stage.name === work.stage) return BAR_OF_TONE[this.reading.tone];
      const steps = work.steps.filter((step) => step.stage === stage.name);
      return steps.length > 0 && steps.every((step) => step.state === 'done') ? 'is-done' : '';
    });
  }
}
