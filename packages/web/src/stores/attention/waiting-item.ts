import type { Actor } from '@t-flow/contract';
import { ticketBeside } from '../links/work-links';
import { addressOfWork } from '../router/route';
import { stopwatch } from '../time/spans';
import type { WorkReading } from '../works/work-reading';

/** One thing that waits on the human, as the list under the pill shows it. */
export class WaitingItem {
  constructor(private readonly reading: WorkReading) {}

  get id(): string {
    return this.reading.id;
  }

  /** What to do: "Review the tests", "Failed · Implement", "Answer a question". */
  get todo(): string {
    return this.reading.todo;
  }

  get title(): string {
    return this.reading.work.title;
  }

  /** The work it is about: `#412 Rate-limit the events API per API key`. */
  get where(): string {
    const ticket = ticketBeside(this.reading.work);
    return ticket === null ? this.title : `${ticket} ${this.title}`;
  }

  /** The id of the repository the work is in. */
  get repository(): string {
    return this.reading.work.repository;
  }

  get href(): string {
    return addressOfWork(this.id);
  }

  /** How long it has waited: `14:07`. */
  get clock(): string {
    return stopwatch(this.reading.waitedFor ?? 0);
  }

  get doer(): Actor {
    return this.reading.doer;
  }

  get nodeClass(): string {
    return this.reading.standing.nodeClass;
  }
}
