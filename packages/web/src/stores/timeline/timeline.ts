import type { Actor } from '@t-flow/contract';

/** One step, drawn: a circle when the agent does it, a diamond when the human does. */
export interface TimelineNode {
  key: string;
  stepName: string;
  doer: Actor;
  /** The class that draws its state: `is-done`, `is-working`. Empty: not started. */
  stateClass: string;
  /** The node as a screen reader hears it: "Review the tests. You. Waiting on you 14m." */
  name: string;
  /** The small print under its name on a large timeline: how long it took, or is taking. */
  meta: string | null;
  /** For a finished step: the address of the moment it began in the session. */
  href: string | null;
  /** True for each step the last request for changes sent the work back over. */
  inReturn: boolean;
  startsReturn: boolean;
  endsReturn: boolean;
}

/** One stage, drawn: its name over its steps. */
export interface TimelineStage {
  key: string;
  name: string;
  isDone: boolean;
  isCurrent: boolean;
  nodes: TimelineNode[];
}

/** From how many stages on a timeline is drawn smaller, to fit a row. */
const DENSE_FROM = 7;

/** The least width of a step, in pixels, under which its name runs into the one beside it. */
const NAMED_FROM = 60;

/**
 * A flow drawn as a rail of stages, each a run of steps. It is built from a flow alone, or from
 * a piece of work and its progress: never from what a stage is called or how many there are.
 */
export class Timeline {
  constructor(
    /** The whole timeline as a screen reader hears it: where the work stands. */
    readonly name: string,
    readonly stages: TimelineStage[],
    /** The last request for changes, in words: "Sent back from Approve the code to Plan, in cycle 1." */
    readonly sentBack: string | null = null,
  ) {}

  get isDense(): boolean {
    return this.stages.length >= DENSE_FROM;
  }

  /** Whether every step can be named in a large timeline that is this many pixels wide. */
  hasRoomForNames(width: number): boolean {
    const steps = this.stages.reduce((count, stage) => count + stage.nodes.length, 0);
    return width >= steps * NAMED_FROM;
  }

  /** The columns of a row's timeline: equal shares, and room for the current stage's whole name. */
  get rowColumns(): string {
    return this.stages
      .map((stage) => `minmax(${stage.isCurrent ? 'max-content' : 'min-content'}, 1fr)`)
      .join(' ');
  }

  /** The columns of a large timeline: each stage as wide as it has steps to name. */
  get largeColumns(): string {
    return this.stages.map((stage) => `${stage.nodes.length}fr`).join(' ');
  }
}

/** Who does a step, as the app says it. */
export function doerName(doer: Actor): string {
  switch (doer) {
    case 'agent':
      return 'Agent';
    case 'human':
      return 'You';
    default:
      return doer satisfies never;
  }
}
