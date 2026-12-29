import type { Actor, Handoff, HistoryCycle, HistoryEvent } from '@t-flow/contract';
import { startedFrom } from '../links/work-links';
import { stopwatch, timeOf, timeOfDay } from '../time/spans';
import type { WorkReading } from '../works/work-reading';

/** One event of a work's history, as a line. `lead` is set in heavier type. */
export interface HistoryLine {
  key: string;
  doer: Actor;
  nodeClass: string;
  lead: string;
  rest: string;
  time: string;
  /** What the human wrote with a decision. */
  note: string | null;
  /** The handoff a decision judged, to link to. */
  judged: string | null;
}

/** One cycle of the history: a lap of the flow, from its start to a request for changes or the end. */
export interface HistoryLap {
  cycle: number;
  /** `Cycle 2` */
  name: string;
  isCurrent: boolean;
  /** When it ran and how it ended: "now · started 14:06". */
  summary: string;
  lines: HistoryLine[];
}

/** Tells a work's history in words, from what the server recorded and the work as it stands. */
export class HistoryTeller {
  constructor(
    private readonly reading: WorkReading,
    private readonly handoffs: Handoff[],
  ) {}

  tell(cycles: HistoryCycle[]): HistoryLap[] {
    return cycles.map((cycle) => ({
      cycle: cycle.cycle,
      name: `Cycle ${cycle.cycle}`,
      isCurrent: cycle.current,
      summary: this.summaryOf(cycle),
      lines: cycle.events.map((event, index) => this.lineOf(event, `${cycle.cycle}:${index}`)),
    }));
  }

  private summaryOf(cycle: HistoryCycle): string {
    const newest = cycle.events[0];
    const oldest = cycle.events.at(-1);
    const started = oldest ? timeOfDay(timeOf(oldest.at)) : '';
    if (cycle.current) {
      return this.reading.isDone ? `started ${started} · finished` : `now · started ${started}`;
    }
    const ended = newest ? timeOfDay(timeOf(newest.at)) : '';
    return `${started} to ${ended} · ended when you asked for changes`;
  }

  private lineOf(event: HistoryEvent, key: string): HistoryLine {
    const time = timeOfDay(timeOf(event.at));
    const line = { key, time, note: event.note, judged: null, nodeClass: 'is-done' };
    switch (event.what) {
      case 'added':
        return { ...line, doer: 'human', lead: 'You added the work', rest: this.addedFrom() };
      case 'step-done':
        return { ...line, doer: 'agent', ...this.handedOver(event) };
      case 'approved':
        return {
          ...line,
          doer: 'human',
          lead: `You approved: ${event.step}`,
          rest: '',
          judged: event.handoff,
        };
      case 'changes-requested':
        return {
          ...line,
          doer: 'human',
          nodeClass: 'is-returned',
          lead: 'You requested changes',
          rest: ` at ${event.step}${this.backTo(event)}`,
          judged: event.handoff,
        };
      case 'marked-done':
        return { ...line, doer: 'human', lead: `You marked it done: ${event.step}`, rest: '' };
      case 'now':
        return {
          ...line,
          doer: this.reading.doer,
          nodeClass: this.reading.standing.nodeClass,
          lead: this.reading.standing.phrase,
          rest: ` · ${event.stage} · ${event.step}`,
          time: `${stopwatch(this.reading.now - timeOf(event.at))} so far`,
        };
      default:
        return event.what satisfies never;
    }
  }

  private addedFrom(): string {
    const link = startedFrom(this.reading.work);
    return link === null ? '' : ` from ${link}`;
  }

  /** What the agent handed over when it finished a step: its title, and its line for the board. */
  private handedOver(event: HistoryEvent): { lead: string; rest: string } {
    const handoff = this.handoffs.find((each) => each.id === event.handoff);
    if (!handoff) return { lead: `${event.step}`, rest: ` · ${event.stage}` };
    return { lead: handoff.title, rest: handoff.brief ? ` · ${handoff.brief}` : '' };
  }

  private backTo(event: HistoryEvent): string {
    const { shape } = this.reading;
    const at = shape.find(event.stage ?? '', event.step ?? '');
    const stage = at ? shape.returnStageOf(at.step) : null;
    return stage ? ` · back to ${stage.name}` : '';
  }
}
