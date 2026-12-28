import type { LimitUsage } from '@t-flow/contract';
import { spellAhead, timeOf } from '../time/spans';
import type { UsageLevel } from './usage-level';

/** From here on a limit is said to run low. */
const LOW_FROM = 75;

/** One of the plan's limits as the status bar shows it: how much is used, and when it resets. */
export class LimitReading {
  constructor(
    private readonly names: Pick<UsageLevel, 'name' | 'label'>,
    private readonly limit: LimitUsage,
    private readonly now: number,
  ) {}

  get level(): UsageLevel {
    const { percent, tone, resets } = this;
    return {
      ...this.names,
      percent,
      reading: tone === 'out' ? 'limit reached' : `${percent}%`,
      tone,
      small: resets,
      inWords: [`${percent}% used`, this.warning, resets]
        .filter((part) => part !== null)
        .join(', '),
    };
  }

  /** In whole percent. It says 100 only of a limit that is reached. */
  private get percent(): number {
    return Math.floor(this.limit.percent);
  }

  private get tone(): UsageLevel['tone'] {
    if (this.percent >= 100) return 'out';
    return this.percent >= LOW_FROM ? 'low' : 'plain';
  }

  private get warning(): string | null {
    if (this.tone === 'plain') return null;
    return this.tone === 'low' ? 'running low' : 'limit reached';
  }

  /** `resets in 3h 00m`. `null` when it is not known, or that moment has passed. */
  private get resets(): string | null {
    if (this.limit.resetsAt === null) return null;
    const ahead = timeOf(this.limit.resetsAt) - this.now;
    return ahead > 0 ? `resets in ${spellAhead(ahead)}` : null;
  }
}
