import type { ErrorCode, WorkState } from '@t-flow/contract';
import { Refusal } from '../errors/refusal.js';
import { FlowCourse, type Place } from '../flows/flow-course.js';
import type { Clock } from '../system/clock.js';
import type { Places } from './places.js';
import type { WorkRecord } from './work-record.js';

/** The states in which the work's agent holds one of the places agents run in. */
export const HOLDS_A_PLACE: Record<WorkState, boolean> = {
  queued: false,
  working: true,
  waiting: false,
  asking: true,
  paused: false,
  interrupted: false,
  failed: false,
  done: false,
};

/** The states in which the next move is the human's. */
export const NEEDS_YOU: Record<WorkState, boolean> = {
  queued: false,
  working: false,
  waiting: true,
  asking: true,
  paused: false,
  interrupted: true,
  failed: true,
  done: false,
};

/**
 * Where a piece of work stands: its state, the step of its flow it is on, and the place its
 * agent holds. Every change of state goes through here, so the places and the times stay true.
 */
export class Standing {
  readonly course: FlowCourse;

  constructor(
    readonly record: WorkRecord,
    private readonly places: Places,
    private readonly clock: Clock,
  ) {
    this.course = new FlowCourse(record.flow);
  }

  is(...states: WorkState[]): boolean {
    return states.includes(this.record.state);
  }

  /** Refuses, with this code, unless the work is in one of these states. */
  mustBe(states: WorkState[], code: ErrorCode, message: string): void {
    if (!this.is(...states)) throw new Refusal(code, message);
  }

  /** The step the work is on. Finished work is on none. */
  get place(): Place {
    if (this.record.position === null) {
      throw new Refusal('work_done', `"${this.record.title}" is done.`);
    }
    return this.course.at(this.record.position);
  }

  /** Changes the state, and with it who holds a place and since when the human is waited on. */
  become(next: WorkState): void {
    const before = this.record.state;
    if (HOLDS_A_PLACE[before] && !HOLDS_A_PLACE[next]) this.vacate();
    if (!HOLDS_A_PLACE[before] && HOLDS_A_PLACE[next]) this.places.take(this.record.overLimit);
    this.record.state = next;
    if (next !== 'queued') this.record.queueTicket = null;
    // Whoever is set to work while a limit is reached tries whether Claude answers all the same.
    this.record.planLimit = next === 'working' && this.places.hold !== null ? 'tries' : null;
    if (!NEEDS_YOU[next]) this.record.needsYouSince = null;
    else this.record.needsYouSince ??= this.clock.timestamp();
  }

  /** Puts the work on a step, which begins now. */
  arriveAt(place: Place): void {
    this.record.position = place.index;
    this.record.stepTimes[place.index] = { startedAt: this.clock.timestamp(), endedAt: null };
    this.record.said = null;
    this.record.command = null;
    this.record.resumed = false;
    this.record.needsYouSince = null;
  }

  /** Completes the step the work is on, and gives the one after it, if there is one. */
  completeStep(): Place | null {
    const place = this.place;
    const times = this.record.stepTimes[place.index];
    if (times) times.endedAt = this.clock.timestamp();
    return this.course.after(place);
  }

  /** Starts the next cycle at an earlier step: that step and every one after it are still to do. */
  goBackTo(place: Place): void {
    this.record.cycle += 1;
    this.record.stepTimes = this.record.stepTimes.map((times, index) =>
      index < place.index ? times : null,
    );
  }

  /** Ends the work: it is on no step any more. */
  finish(): void {
    this.record.position = null;
    this.record.doneAt = this.clock.timestamp();
    this.become('done');
  }

  /** Whether its agent is at work, or waits for an answer: both take one of the places there are. */
  get holdsAPlace(): boolean {
    return HOLDS_A_PLACE[this.record.state];
  }

  /** Whether the agent may work on in the place it holds: there are enough, or the human gave it one. */
  get keepsItsPlace(): boolean {
    return this.record.overLimit || this.places.areEnough;
  }

  /** Puts the work at the back of the queue, unless it has its place in that. */
  queue(): void {
    this.become('queued');
    this.record.queueTicket ??= this.places.ticket();
  }

  /** Gives up the place the work's agent holds, if it holds one. */
  vacate(): void {
    if (!this.holdsAPlace) return;
    this.places.give(this.record.overLimit);
    this.record.overLimit = false;
  }
}
