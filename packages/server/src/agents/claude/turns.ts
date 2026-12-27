/** How a turn of the agent's ended, as far as T-Flow needs telling. */
export type TurnEnd =
  /** The agent rests: it has read all it was told, and waits. */
  | 'rests'
  /** The agent was told more meanwhile, which it reads at once: its next turn follows. */
  | 'goes-on'
  /** T-Flow itself cut the turn short. */
  | 'was-cut-short';

/**
 * The turns of one agent: whether one is running, what it was told that no finished turn has
 * read yet, and whether T-Flow cut the running one short. From these it is told, when a turn
 * ends, whether the agent now rests.
 */
export class Turns {
  private readonly unread = new Set<string>();
  private running = false;
  private cutting = false;

  /** True while the agent is at work on something it was told. */
  get isRunning(): boolean {
    return this.running;
  }

  /** The agent is told something, under this id: a turn will read it. */
  told(message: string): void {
    this.unread.add(message);
    this.running = true;
  }

  /** T-Flow cuts the running turn short: its end is no news. */
  cutShort(): void {
    this.cutting = true;
  }

  /** A turn ended, having read these messages. */
  ended(read: readonly string[]): TurnEnd {
    for (const message of read) this.unread.delete(message);
    const wasCutShort = this.cutting;
    this.cutting = false;
    if (this.unread.size > 0) return 'goes-on';
    this.running = false;
    return wasCutShort ? 'was-cut-short' : 'rests';
  }

  /** The agent's process is gone, and whatever turn it was in with it. */
  forget(): void {
    this.unread.clear();
    this.running = false;
    this.cutting = false;
  }
}
