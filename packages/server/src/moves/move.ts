import type { WorkState } from '@t-flow/contract';
import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import type { EntryRepository } from '../session/entry.repository.js';
import type { Mailbox } from '../session/mailbox.js';
import { StoredTranscript } from '../session/stored-transcript.js';
import type { Clock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';
import { FollowUps } from '../work/follow-ups.js';
import type { Instructions } from '../work/instructions.js';
import type { Places } from '../work/places.js';
import { Work } from '../work/work.js';
import type { WorkRecord } from '../work/work-record.js';
import { News } from './news.js';

/** What every move needs to load work, write its transcript and deliver its messages. */
export interface MoveParts {
  works: WorkRepository;
  entries: EntryRepository;
  mailbox: Mailbox;
  instructions: Instructions;
  clock: Clock;
  ids: IdGenerator;
}

/**
 * One thing that happens on the board, and everything that follows from it at once: a human
 * approves, an agent hands over, the server takes over what an earlier one left. A move hands
 * out the work it touches, and is saved whole or not at all.
 */
export class Move {
  readonly news = new News();
  /** What follows, by the repository it is to be done in. That of the work that was asked about is first. */
  readonly followUps = new Map<string, FollowUps>();
  private readonly inHand = new Map<string, Work>();

  constructor(
    private readonly parts: MoveParts,
    private readonly places: Places,
    /** The repositories agents run in now. What the board does by itself, it does in these alone. */
    private readonly ready: readonly string[],
  ) {}

  /** A piece of work to act on. What happens to it in this move is saved with the move. */
  work(id: string): Work {
    const held = this.inHand.get(id);
    if (held) return held;
    const record = this.parts.works.find(id);
    if (!record) throw new Refusal('not_found', `There is no work "${id}".`);
    return this.hold(record);
  }

  /**
   * All the work that is in one of these states now, oldest first, to act on. Not that on hold: in a
   * repository that is not ready nothing changes.
   */
  workIn(states: readonly WorkState[]): Work[] {
    return this.parts.works.inStates(this.ready, states).map(({ id }) => this.work(id));
  }

  /** How many places there are for some that hold one each, beside all others that do. */
  roomFor(some: number): number {
    return this.places.roomFor(some);
  }

  /** Puts a new piece of work on the board. */
  add(record: WorkRecord): Work {
    this.parts.works.insert(record);
    return this.hold(record);
  }

  /** Takes a piece of work off the board for good, with everything kept of it. `files`: their ids. */
  remove(work: Work, files: string[]): void {
    work.leave();
    const left = this.followUpsIn(work.record.repository);
    left.add({ kind: 'discard-files', work: work.id, files });
    this.inHand.delete(work.id);
    this.parts.works.delete(work.id);
    this.news.gone(work.id);
  }

  /** The limit that held every agent up has reset, or it is time to try whether it has. */
  endHold(): void {
    const sure = this.places.hold?.resetsAt !== null;
    this.places.open();
    this.goOnAfterLimit(sure);
  }

  /**
   * Finishes the move: when Claude answers again, every agent that waited for it goes on. Then
   * each agent that can now read its messages reads them, and each place that came free goes to
   * the work that has queued longest.
   */
  settle(): void {
    if (this.places.hold === null) this.goOnAfterLimit(true);
    for (;;) {
      for (const work of this.inHand.values()) this.parts.mailbox.deliver(work, this.news);
      this.save();
      const next = this.places.free ? this.parts.works.queue(this.ready)[0] : undefined;
      if (!next) return;
      this.work(next.id).start();
    }
  }

  private goOnAfterLimit(sure: boolean): void {
    for (const { id } of this.parts.works.heldUp(this.ready)) this.work(id).goOnAfterLimit(sure);
  }

  private hold(record: WorkRecord): Work {
    const { entries, instructions, clock, ids } = this.parts;
    const transcript = new StoredTranscript(record, entries, ids, clock, this.news);
    const work = new Work(record, {
      transcript,
      followUps: this.followUpsIn(record.repository),
      places: this.ready.includes(record.repository) ? this.places : this.places.apart(),
      instructions,
      clock,
      ids,
    });
    this.inHand.set(record.id, work);
    this.news.touched(record.id);
    return work;
  }

  private followUpsIn(repository: string): FollowUps {
    const known = this.followUps.get(repository) ?? new FollowUps();
    this.followUps.set(repository, known);
    return known;
  }

  private save(): void {
    for (const work of this.inHand.values()) this.parts.works.update(work.record);
  }
}
