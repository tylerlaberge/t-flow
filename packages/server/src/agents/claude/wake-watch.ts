/** How long an agent may wait for what it left running before the human is told that it stopped. */
const LONGEST_WAIT_MS = 30 * 60_000;
/** How soon Claude Code wakes an agent once the last of what it left running has ended. */
const WAKES_WITHIN_MS = 10_000;

/**
 * Watches over an agent that ended its turn to wait for what it left running in the background.
 * Claude Code wakes it when that ends. An agent that is not woken has simply stopped, as when what
 * it left running is a server that never ends: that must not go unnoticed.
 */
export class WakeWatch {
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly didNotWake: () => void) {}

  /** The agent begins to wait. */
  begin(): void {
    this.within(LONGEST_WAIT_MS);
  }

  /** Nothing of the agent's runs any more: it wakes now, or not at all. */
  nothingRuns(): void {
    if (this.timer !== null) this.within(WAKES_WITHIN_MS);
  }

  /** The agent waits no longer: it woke, was told something, or was ended. */
  end(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private within(milliseconds: number): void {
    this.end();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.didNotWake();
    }, milliseconds);
    this.timer.unref();
  }
}
