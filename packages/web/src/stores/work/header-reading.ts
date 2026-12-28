import type { UsageLevel } from '../project/usage-level';
import { tokens } from '../project/usage-reading';
import { spell } from '../time/spans';
import type { WorkReading } from '../works/work-reading';
import { ContextReading } from './context-reading';

/** The header of an open piece of work, read from the work: its turn, its chips, its meters. */
export class HeaderReading {
  constructor(private readonly reading: WorkReading) {}

  /** Whose turn it is, in the header's words: the human's turn is "Your turn". */
  get turn(): { label: string; tone: string } {
    const turn = this.reading.turn;
    return turn.tone === 'you' ? { label: 'Your turn', tone: 'you' } : turn;
  }

  /** The pull request as the header's chip says it: `#449 draft`. */
  get pullRequest(): { text: string; name: string; href: string } | null {
    const pullRequest = this.reading.work.pullRequest;
    if (!pullRequest) return null;
    const state = pullRequest.state === 'open' ? '' : ` ${pullRequest.state}`;
    return {
      text: `#${pullRequest.number}${state}`,
      name: `Pull request #${pullRequest.number}, ${pullRequest.state}`,
      href: pullRequest.url,
    };
  }

  /** How long the work has run in all: `1h 31m`. */
  get running(): string {
    return spell(this.reading.runningFor);
  }

  /** What the work has used: `1.94M tok`. */
  get tokens(): string {
    const { inputTokens, outputTokens } = this.reading.work.usage;
    return `${tokens(inputTokens + outputTokens)} tok`;
  }

  /** How full its agent's context is. `null` until the agent has said it. */
  get context(): UsageLevel | null {
    const { context } = this.reading.work;
    return context && new ContextReading(context).level;
  }
}
