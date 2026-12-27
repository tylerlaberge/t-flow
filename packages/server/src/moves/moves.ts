import type { Announcer } from '../events/announcer.js';
import type { Database } from '../store/database.js';
import { Headcount } from '../work/headcount.js';
import { Places } from '../work/places.js';
import type { FollowThrough } from './follow-through.js';
import { Move, type MoveParts } from './move.js';

/**
 * Makes the moves on the board, one at a time. A move decides, in memory and in one database
 * transaction, so it is saved whole before anything else happens. Then the app is told, and
 * then the agents and the worktrees are: whoever asked for the move waits for all of it.
 */
export class Moves {
  constructor(
    private readonly database: Database,
    private readonly parts: MoveParts,
    /** How many agents may run at once. */
    private readonly limit: number,
    private readonly announcer: Announcer,
    private readonly followThrough: FollowThrough,
  ) {}

  async make<Answer>(decide: (move: Move) => Answer): Promise<Answer> {
    const move = new Move(this.parts, this.placesNow());
    const answer = this.database.transaction(() => {
      const decided = decide(move);
      move.settle();
      return decided;
    });
    this.announcer.announce(move.news);
    await this.followThrough.carryOut(move.followUps.all);
    return answer;
  }

  private placesNow(): Places {
    const { running } = new Headcount(this.parts.works.countByState());
    return new Places(this.limit, running, this.parts.works.lastTicket());
  }
}
