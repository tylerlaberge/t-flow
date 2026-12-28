import type { Moves } from '../moves/moves.js';
import type { Restored, Takeover } from '../project/takeover.js';
import type { Log } from '../system/log.js';
import { HOLDS_A_PLACE } from '../work/standing.js';
import type { WorkRecord } from '../work/work-record.js';
import type { WorkRepository } from './work.repository.js';

/**
 * What a server does first: it takes over the work an earlier server left, whether that one
 * was stopped or killed. Every piece of work is where it was. Agents that were working go on,
 * but one that was in the middle of a command waits for the human. It does the same for a repository
 * that agents may run in only later: the human trusts it now, or it is there again, or its board has
 * just arrived.
 *
 * No more agents go on than there are places, whatever comes together. A question stays in front of
 * the human, so those that ask are counted first. Then those that worked go on, oldest first, and the
 * rest queue.
 */
export class Restoration {
  constructor(
    private readonly moves: Moves,
    private readonly works: WorkRepository,
    private readonly takeover: Takeover,
    private readonly log: Log,
  ) {}

  async restore(repositories: readonly string[]): Promise<void> {
    const left = this.works.unfinished(repositories);
    try {
      await this.takeUp(left);
    } catch (error) {
      this.log.error('The work an earlier server left could not all be taken up at once.', error);
      await this.takeUpOneByOne(left);
    }
  }

  /**
   * Takes up what can be taken up. What cannot stays as it was left, and is no matter of the rest.
   * Work that queued is not touched: an earlier one of these moves may have started it.
   */
  private async takeUpOneByOne(left: readonly WorkRecord[]): Promise<void> {
    for (const work of left.filter(({ state }) => state !== 'queued')) {
      try {
        await this.takeUp([work]);
      } catch (error) {
        this.log.error(`"${work.title}" could not be taken up.`, error);
      }
    }
  }

  /** The move is made at once, before anything is waited for. */
  private async takeUp(left: readonly WorkRecord[]): Promise<void> {
    if (left.length === 0) return;
    await this.moves.make((move) => {
      const found: Restored = { resumed: 0, waitingOnYou: 0, gatesOpen: 0 };
      // A place that the human gave beyond the limit is not one of those to share out.
      const holding = left.filter((work) => HOLDS_A_PLACE[work.state] && !work.overLimit);
      const asking = holding.filter(({ state }) => state === 'asking').length;
      let room = move.roomFor(holding.length) - asking;
      for (const { id, state, overLimit } of left) {
        const work = move.work(id);
        const sharesThem = state === 'working' && !overLimit;
        work.recover(!sharesThem || room > 0);
        if (sharesThem && work.state === 'working') room -= 1;
        if (work.state === 'working' || work.state === 'asking') found.resumed += 1;
        if (work.state === 'interrupted') found.waitingOnYou += 1;
        if (work.state === 'waiting') found.gatesOpen += 1;
      }
      this.takeover.add(found);
    });
  }
}
