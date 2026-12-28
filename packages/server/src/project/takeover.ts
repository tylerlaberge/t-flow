import type { Project } from '@t-flow/contract';

/** What a server found when it took over the work an earlier one left. */
export type Restored = NonNullable<Project['restored']>;

/**
 * What this server took over at its start, for as long as it runs: the project tells it, so
 * that the app can say what was restored. Nothing, on a first start.
 */
export class Takeover {
  private found: Restored | null = null;

  get restored(): Restored | null {
    return this.found;
  }

  record(restored: Restored | null): void {
    this.found = restored;
  }
}
