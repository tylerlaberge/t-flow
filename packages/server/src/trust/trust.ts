import { Refusal } from '../errors/refusal.js';
import type { Clock } from '../system/clock.js';
import type { Repository } from '../workspace/repository.js';
import type { TrustRepository } from './trust.repository.js';

/**
 * Whether the human trusts the repository. An agent runs what the repository brings: its hooks,
 * its MCP servers, its instructions, and what T-Flow's flows there say. Whoever cloned it may have
 * written none of that, so nothing of an agent runs, and nothing changes, before they say so. It
 * is asked once, and holds for every worktree of the repository.
 */
export class Trust {
  constructor(
    private readonly trusts: TrustRepository,
    private readonly repository: Pick<Repository, 'gitFolder'>,
    private readonly clock: Clock,
  ) {}

  get isGiven(): boolean {
    return this.trusts.has(this.repository.gitFolder);
  }

  give(): void {
    if (this.isGiven) return;
    this.trusts.keep(this.repository.gitFolder, this.clock.timestamp());
  }

  /** Refuses whatever may only happen in a repository the human trusts. */
  check(): void {
    if (this.isGiven) return;
    throw new Refusal(
      'not_trusted',
      'This repository is not trusted yet. T-Flow asks you in the app, and changes nothing before you say so.',
    );
  }
}
