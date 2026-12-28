import type { Work } from '@t-flow/contract';
import { timeOf } from '../time/spans';

/** When a time is not known, the work sorts as if it were the newest. */
const NEVER = Number.POSITIVE_INFINITY;

const since = (time: string | null) => (time === null ? NEVER : timeOf(time));

/** Compares two times that may both be unknown, which count as equal. */
const earlierFirst = (one: number, other: number) => (one === other ? 0 : one - other);

/**
 * All work, sorted into the bands of the board. "Needs you" is what waits on the human, oldest
 * wait first. "In flight" is what the agents have, in the order it was added, so rows hold
 * still. "On hold" is what nothing can happen to, since its repository is not there or not
 * trusted. "Done" is what is finished, the last to finish first, split at the start of today.
 */
export class Bands {
  readonly needsYou: Work[];
  readonly inFlight: Work[];
  readonly onHold: Work[];
  readonly doneToday: Work[];
  readonly doneEarlier: Work[];

  /** `isOnHold`: whether nothing can happen to the work, for want of its repository. */
  constructor(works: Work[], today: number, isOnHold: (work: Work) => boolean = () => false) {
    const unfinished = works.filter((work) => work.state !== 'done');
    const open = unfinished.filter((work) => !isOnHold(work));
    const done = works
      .filter((work) => work.state === 'done')
      .sort((one, other) => earlierFirst(since(other.doneAt), since(one.doneAt)));
    const isToday = (work: Work) => since(work.doneAt) >= today;

    this.needsYou = open
      .filter((work) => work.needsYou)
      .sort((one, other) => earlierFirst(since(one.needsYouSince), since(other.needsYouSince)));
    this.inFlight = open.filter((work) => !work.needsYou);
    this.onHold = unfinished.filter(isOnHold);
    this.doneToday = done.filter(isToday);
    this.doneEarlier = done.filter((work) => !isToday(work));
  }
}
