import type { Project } from '@t-flow/contract';

/** What a server found where it took over the work an earlier one left. */
export type Restored = NonNullable<Project['restored']>;

/**
 * What this server took over, at its start and since, for as long as it runs: the project tells it, so
 * that the app can say what was restored. Nothing, on a first start.
 */
export class Takeover {
  private found: Restored | null = null;

  get restored(): Restored | null {
    return this.found;
  }

  /** Another repository was taken up: at the start, or later, once agents could run in it. */
  add(more: Restored): void {
    const before = this.found;
    const lost = (before?.lost ?? 0) + (more.lost ?? 0);
    this.found = {
      resumed: (before?.resumed ?? 0) + more.resumed,
      waitingOnYou: (before?.waitingOnYou ?? 0) + more.waitingOnYou,
      gatesOpen: (before?.gatesOpen ?? 0) + more.gatesOpen,
      ...(lost > 0 && { lost }),
    };
  }
}
