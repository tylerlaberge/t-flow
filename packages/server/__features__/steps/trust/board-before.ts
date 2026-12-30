import type { Entry, Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** All that T-Flow shows of the work there is. */
interface Shown {
  board: Work[];
  sessions: Entry[][];
}

/** The board as it was before a scenario did what it is about, to see that nothing came of that. */
export class BoardBefore {
  private kept: Shown | null = null;

  constructor(private readonly world: TFlowWorld) {}

  async note(): Promise<void> {
    this.kept = await this.now();
  }

  get noted(): Shown {
    if (this.kept === null) throw new Error('No step before this one looked at the board.');
    return this.kept;
  }

  async now(): Promise<Shown> {
    const { api } = await this.world.tFlow();
    const board = await api.listWork();
    const sessions = await Promise.all(board.map(({ id }) => api.session(id)));
    return { board, sessions: sessions.map(({ entries }) => entries) };
  }
}
