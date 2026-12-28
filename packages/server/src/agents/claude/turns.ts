/** How a turn of the agent's ended, as far as T-Flow needs telling. */
export type TurnEnd =
  /** The agent rests: it has read all it was told, and waits. */
  | 'rests'
  /** The agent waits for what it left running in the background, and goes on by itself after. */
  | 'waits'
  /** The agent was told more meanwhile, which it reads at once: its next turn follows. */
  | 'goes-on'
  /** T-Flow itself cut the turn short. */
  | 'was-cut-short';

/** How a turn came to begin. */
export type TurnBeginning =
  /** T-Flow told the agent something. */
  | 'was-told'
  /** The agent began by itself: something it had left running has ended. */
  | 'woke'
  /** It began by itself, though T-Flow has stopped it and told it nothing since. */
  | 'is-held';

/**
 * The turns of one agent: whether one is running, what it was told that no finished turn has
 * read yet, what it left running in the background, and whether T-Flow has stopped it. From
 * these it is told, when a turn ends, whether the agent now rests, and when one begins, why.
 */
export class Turns {
  private readonly unread = new Set<string>();
  private running = false;
  private cutting = false;
  /** T-Flow stopped the agent, which goes on only once it is told something. */
  private held = false;
  private behind = 0;

  /** True while the agent is at work on something. */
  get isRunning(): boolean {
    return this.running;
  }

  /** True once T-Flow has stopped it, until it is told something. */
  get isHeld(): boolean {
    return this.held;
  }

  /** The agent is told something, under this id: a turn will read it. */
  told(message: string): void {
    this.unread.add(message);
    this.running = true;
    this.held = false;
  }

  /** So much of what the agent started now runs in the background. */
  runsBehind(count: number): void {
    this.behind = count;
  }

  /** T-Flow stops the agent. The end of the turn that runs, if one does, is no news. */
  cutShort(): void {
    this.held = true;
    this.cutting = this.running;
  }

  /** A turn began. */
  began(): TurnBeginning {
    if (this.running) return 'was-told';
    this.running = true;
    this.cutting = this.held;
    return this.held ? 'is-held' : 'woke';
  }

  /** A turn ended, having read these messages. */
  ended(read: readonly string[]): TurnEnd {
    for (const message of read) this.unread.delete(message);
    const wasCutShort = this.cutting;
    this.cutting = false;
    if (this.unread.size > 0) return 'goes-on';
    this.running = false;
    if (wasCutShort) return 'was-cut-short';
    return this.behind > 0 ? 'waits' : 'rests';
  }

  /** The agent's process is gone, with whatever turn it was in and all it had started. */
  forget(): void {
    this.unread.clear();
    this.running = false;
    this.cutting = false;
    this.held = false;
    this.behind = 0;
  }
}
