import type { Entry } from '@t-flow/contract';

/**
 * What a move changed that the app must hear of: lines of transcripts, work that moved, queues
 * of unread messages, work that is gone. Collected while the move is made, told once it is saved.
 */
export class News {
  readonly entries: { work: string; entry: Entry }[] = [];
  readonly works = new Set<string>();
  readonly queues = new Set<string>();
  readonly removed: string[] = [];

  /** A line of a work's transcript was written, or rewritten. */
  wrote(work: string, entry: Entry): void {
    this.entries.push({ work, entry });
  }

  /** Something about a piece of work may have changed. */
  touched(work: string): void {
    this.works.add(work);
  }

  /** A work's queue of unread messages changed. */
  queueChanged(work: string): void {
    this.queues.add(work);
  }

  gone(work: string): void {
    this.works.delete(work);
    this.queues.delete(work);
    this.removed.push(work);
  }
}
