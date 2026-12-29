import type { ReachedLimit } from '../agent/puppet-agent.js';
import type { TFlowWorld } from './t-flow-world.js';

const SECOND = 1_000;

/** Longer than any scenario takes. */
export const THREE_HOURS = 3 * 60 * 60;

/** The limits of the Claude plan that agents reach in a scenario: Claude refuses them until it resets. */
export class ReachedLimits {
  /** When the last of them resets, in milliseconds. */
  private last: number | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Each of these agents reaches the same limit, which resets for all of them at the same moment. */
  async reachedBy(works: string[], which: ReachedLimit['which'], seconds: number): Promise<void> {
    const { agents } = await this.world.tFlow();
    this.last = Date.now() + seconds * SECOND;
    const limit = { which, resetsAt: new Date(this.last).toISOString() };
    for (const id of works) await agents.of({ id }).reachesLimit(limit);
  }

  /** Claude says neither which limit it is, nor when it resets. */
  async unknownReachedBy(work: string): Promise<void> {
    const { agents } = await this.world.tFlow();
    await agents.of({ id: work }).reachesLimit(null);
  }

  get resetsAt(): number {
    if (this.last === null) throw new Error('No step before this one has a limit reached.');
    return this.last;
  }
}
