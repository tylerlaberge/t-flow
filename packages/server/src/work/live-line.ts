import type { Handoff, HeavyCommand, HeavyCount } from '@t-flow/contract';
import { FlowCourse } from '../flows/flow-course.js';
import type { PlanHold } from '../limits/plan-hold.js';
import type { WorkRecord } from './work-record.js';

/** How many agents run against the limit: what queued work says it waits for. */
export interface PlacesNow {
  running: number;
  limit: number;
}

/** The heavy commands of the work, and how many run over all agents: what one waits for. */
export interface HeavyNow {
  own: HeavyCommand[];
  /** `null`: no command is heavy. */
  all: HeavyCount | null;
}

/** The one line a piece of work says about what is happening to it now. */
export class LiveLine {
  constructor(
    private readonly work: WorkRecord,
    /** What was handed over for the open gate, if the work waits at one. */
    private readonly handoff: Handoff | null,
    private readonly places: PlacesNow,
    private readonly heavy: HeavyNow,
    /** The hold a reached limit of the plan puts on every agent, if one stands. */
    private readonly hold: PlanHold | null,
  ) {}

  get text(): string | null {
    const { state } = this.work;
    switch (state) {
      case 'queued':
        return this.hold
          ? `Starts when your ${this.hold.name} resets.`
          : `Starts when an agent is free. ${this.places.running} of ${this.places.limit} are running.`;
      case 'working':
        return this.limitWaitedFor ?? this.turnWaitedFor ?? this.work.command ?? this.work.said;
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

  /** What the agent waits for, when Claude refused it. */
  private get limitWaitedFor(): string | null {
    if (this.hold === null || this.work.planLimit !== 'waits') return null;
    const until = this.hold.resetsAt === null ? ' Tries again every 15 minutes.' : '';
    return `Waits for your ${this.hold.name} to reset.${until}`;
  }

  /** What the agent waits for, when it cannot go on before a heavy command has had its turn. */
  private get turnWaitedFor(): string | null {
    const { own, all } = this.heavy;
    const waiting = own.find((command) => command.state === 'waiting');
    if (!waiting || !all) return null;
    const verb = all.running === 1 ? 'is' : 'are';
    return `Waits for a turn to run ${waiting.command}. ${all.running} of ${all.limit} ${verb} running.`;
  }

  /** What the human is to do at a step of their own with nothing handed over. */
  private get guidance(): string | null {
    if (this.work.position === null) return null;
    return new FlowCourse(this.work.flow).at(this.work.position).step.guidance || null;
  }
}
