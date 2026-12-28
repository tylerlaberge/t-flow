import type { Moves } from '../moves/moves.js';
import type { Restored, Takeover } from '../project/takeover.js';
import type { WorkRepository } from './work.repository.js';

/**
 * What a server does first: it takes over the work an earlier server left, whether that one
 * was stopped or killed. Every piece of work is where it was. Agents that were working go on,
 * but one that was in the middle of a command waits for the human.
 */
export class Restoration {
  constructor(
    private readonly moves: Moves,
    private readonly works: WorkRepository,
    private readonly takeover: Takeover,
  ) {}

  async restore(): Promise<void> {
    const restored = await this.moves.make((move): Restored | null => {
      const left = this.works.unfinished();
      if (left.length === 0) return null;
      const found: Restored = { resumed: 0, waitingOnYou: 0, gatesOpen: 0 };
      for (const { id } of left) {
        const work = move.work(id);
        work.recover();
        if (work.state === 'working' || work.state === 'asking') found.resumed += 1;
        if (work.state === 'interrupted') found.waitingOnYou += 1;
        if (work.state === 'waiting') found.gatesOpen += 1;
      }
      return found;
    });
    this.takeover.record(restored);
  }
}
