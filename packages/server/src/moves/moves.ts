import type { Announcer } from '../events/announcer.js';
import type { HoldWatch } from '../limits/hold-watch.js';
import type { PlanHold } from '../limits/plan-hold.js';
import type { PlanHoldRepository } from '../limits/plan-hold.repository.js';
import type { Repositories } from '../repositories/repositories.js';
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
    private readonly holds: PlanHoldRepository,
    private readonly holdWatch: HoldWatch,
    private readonly repositories: Pick<Repositories, 'ready'>,
  ) {}

  async make<Answer>(decide: (move: Move) => Answer): Promise<Answer> {
    const { ready } = this.repositories;
    const places = this.placesNow(ready);
    const before = places.hold;
    const move = new Move(this.parts, places, ready);
    const answer = this.database.transaction(() => {
      const decided = decide(move);
      move.settle();
      if (places.hold !== before) this.keepHold(places.hold, move, ready);
      return decided;
    });
    if (places.hold !== before) this.holdWatch.watch(places.hold);
    this.announcer.announce(move.news);
    await this.followThrough.carryOut(move.followUps);
    return answer;
  }

  /** What queued work waits for is another thing now, so the app hears of all of it. */
  private keepHold(hold: PlanHold | null, move: Move, ready: readonly string[]): void {
    this.holds.keep(hold);
    for (const { id } of this.parts.works.queue(ready)) move.news.touched(id);
  }

  private placesNow(ready: readonly string[]): Places {
    const { running } = new Headcount(this.parts.works.countByState(ready));
    const { works } = this.parts;
    const beyond = works.countOverLimit(ready);
    return new Places(this.limit, running, works.lastTicket(), this.holds.find(), beyond);
  }
}
