import type { Usage } from '@t-flow/contract';
import type { UsageReading } from './agent-report.js';

const NOTHING: Usage = { inputTokens: 0, outputTokens: 0, costUsd: 0 };

/** The tokens of one request to the model. */
interface Tokens {
  inputTokens: number;
  outputTokens: number;
}

/**
 * Keeps what a piece of work has cost in all, across every process that ran its agent.
 *
 * Claude Code counts for one process, and tells the count when a turn ends. A process that ends
 * cleanly saves its count, and the next process of the session goes on from it; one that is
 * killed saves nothing, and the next goes on from whatever was saved before it. Claude Code does
 * not say which it was. So the meter is given the counts Claude Code may have kept, and tells
 * the one this process went on from by its first count: that count, less what its first turn was
 * heard to read, is nearest to the count the process began with.
 */
export class UsageMeter {
  /** What the process's own count started from. Not known until its first turn ends. */
  private startedFrom: Usage | null = null;
  private lastCount: Usage | null = null;
  /** The requests of the turn that is running, whose cost is not told until it ends. */
  private readonly running = new Map<string, Tokens>();

  constructor(
    /** What the work had cost when this process started. */
    private readonly before: Usage,
    /** The counts Claude Code may have kept of the session: what this process may go on from. */
    private readonly kept: readonly Usage[],
  ) {}

  /** Takes a reading in, and gives what the work has cost in all. */
  take(reading: UsageReading): Usage {
    if (reading.at === 'request') {
      const seen = this.running.get(reading.request);
      this.running.set(reading.request, {
        inputTokens: Math.max(reading.inputTokens, seen?.inputTokens ?? 0),
        outputTokens: Math.max(reading.outputTokens, seen?.outputTokens ?? 0),
      });
    } else {
      this.startedFrom ??= this.countItWentOnFrom(reading.count);
      this.lastCount = reading.count;
      this.running.clear();
    }
    return this.total;
  }

  /**
   * The counts Claude Code may keep of the session once this process is gone: the one it held
   * before, if the process is killed, and the process's own, if it ends cleanly. The tokens of a
   * turn that has not ended are in the process's own count already, and its cost is not.
   */
  get mayBeKept(): Usage[] {
    const began = this.startedFrom === null ? this.kept : [this.startedFrom];
    const reached = this.lastCount === null ? this.kept : [this.lastCount];
    const turn = this.tokensOfRunningTurn;
    const own = reached.map((count) => ({
      inputTokens: count.inputTokens + turn.inputTokens,
      outputTokens: count.outputTokens + turn.outputTokens,
      costUsd: count.costUsd,
    }));
    return [...began, ...own];
  }

  private get total(): Usage {
    const spent = this.spentByFinishedTurns;
    const turn = this.tokensOfRunningTurn;
    return {
      inputTokens: this.before.inputTokens + spent.inputTokens + turn.inputTokens,
      outputTokens: this.before.outputTokens + spent.outputTokens + turn.outputTokens,
      costUsd: this.before.costUsd + spent.costUsd,
    };
  }

  private get spentByFinishedTurns(): Usage {
    const count = this.lastCount;
    const from = this.startedFrom;
    if (count === null || from === null) return NOTHING;
    return {
      inputTokens: Math.max(0, count.inputTokens - from.inputTokens),
      outputTokens: Math.max(0, count.outputTokens - from.outputTokens),
      costUsd: Math.max(0, count.costUsd - from.costUsd),
    };
  }

  private get tokensOfRunningTurn(): Tokens {
    let inputTokens = 0;
    let outputTokens = 0;
    for (const request of this.running.values()) {
      inputTokens += request.inputTokens;
      outputTokens += request.outputTokens;
    }
    return { inputTokens, outputTokens };
  }

  /**
   * The kept count the process began with, told from the first count it tells. A session of
   * which nothing was kept begins with nothing.
   */
  private countItWentOnFrom(first: Usage): Usage {
    const beganNear = first.inputTokens - this.tokensOfRunningTurn.inputTokens;
    const howFar = (count: Usage) => Math.abs(count.inputTokens - beganNear);
    return [NOTHING, ...this.kept].reduce((nearest, count) =>
      howFar(count) < howFar(nearest) ? count : nearest,
    );
  }
}
