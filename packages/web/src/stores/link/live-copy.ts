/** Where a copy comes from: a snapshot asked for, and changes heard one at a time. */
export interface CopySource<Snapshot, Change> {
  load(): Promise<Snapshot>;
  take(snapshot: Snapshot): void;
  apply(change: Change): void;
}

/**
 * Keeps a copy of something the server holds. A snapshot is asked for, then each change is
 * applied as it is heard. Changes heard while the snapshot is on its way are held and applied
 * after it, so none is lost and none is overwritten by an older picture.
 */
export class LiveCopy<Snapshot, Change> {
  private held: Change[] | null = null;

  constructor(private readonly source: CopySource<Snapshot, Change>) {}

  /** Asks for a fresh snapshot. Answers false when the server could not give one. */
  async refresh(): Promise<boolean> {
    const held: Change[] = [];
    this.held = held;
    try {
      const snapshot = await this.source.load();
      // A later refresh has taken over: its snapshot is the one to keep.
      if (this.held !== held) return true;
      this.source.take(snapshot);
      for (const change of held) this.source.apply(change);
      return true;
    } catch {
      return false;
    } finally {
      if (this.held === held) this.held = null;
    }
  }

  hear(change: Change): void {
    if (this.held) this.held.push(change);
    else this.source.apply(change);
  }
}
