import type { ContextUsage } from '@t-flow/contract';
import type { Clock } from '../../system/clock.js';

/** While a turn runs, the context is read no more often than this. */
const AT_MOST_EVERY_MS = 15_000;

/** The process whose context is read. */
interface HasContext {
  context(): Promise<ContextUsage>;
}

/**
 * Reads how full an agent's context is, and tells it when it has moved. Claude Code answers from
 * the last response it had, with no call to the model.
 */
export class ContextGauge {
  private readAt = Number.NEGATIVE_INFINITY;
  private last: ContextUsage | null = null;

  constructor(
    private readonly clock: Clock,
    private readonly told: (context: ContextUsage) => Promise<void>,
  ) {}

  /** The agent had a response in the middle of a turn. */
  async moved(process: HasContext): Promise<void> {
    if (this.clock.now().getTime() - this.readAt < AT_MOST_EVERY_MS) return;
    await this.settled(process);
  }

  /** The agent's turn ended: this is where its context stays until it is told more. */
  async settled(process: HasContext): Promise<void> {
    this.readAt = this.clock.now().getTime();
    const context = await this.read(process);
    if (context === null) return;
    if (context.tokens === this.last?.tokens && context.window === this.last.window) return;
    this.last = context;
    await this.told(context);
  }

  /** `null` when the process cannot say, as when it has just ended: what was said last stands. */
  private async read(process: HasContext): Promise<ContextUsage | null> {
    try {
      return await process.context();
    } catch {
      return null;
    }
  }
}
