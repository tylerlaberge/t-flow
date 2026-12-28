import type { ContextUsage } from '@t-flow/contract';
import type { UsageLevel } from '../project/usage-level';
import { tokens } from '../project/usage-reading';

/** How full an agent's context is, for the header of its work and for Details. */
export class ContextReading {
  constructor(private readonly context: ContextUsage) {}

  /**
   * As a meter. It never warns: Claude Code makes room by itself when its context fills up, and
   * there is nothing for the human to do.
   */
  get level(): UsageLevel {
    return {
      name: 'Context',
      label: 'ctx',
      percent: this.whole,
      reading: this.percent,
      tone: 'plain',
      small: null,
      inWords: `${this.percent} full, ${this.inTokens}`,
    };
  }

  /** `23%` */
  get percent(): string {
    return `${this.whole}%`;
  }

  /** `230k of 1M tokens` */
  get inTokens(): string {
    return `${tokens(this.context.tokens)} of ${tokens(this.context.window)} tokens`;
  }

  private get whole(): number {
    return Math.min(100, Math.floor((this.context.tokens / this.context.window) * 100));
  }
}
