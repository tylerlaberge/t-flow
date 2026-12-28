import {
  type AgentPermissions,
  type Project,
  type ProjectTrust,
  type Usage,
  VERSION,
} from '@t-flow/contract';
import type { WorkRepository } from '../board/work.repository.js';
import type { HeavyTurns } from '../heavy/heavy-turns.js';
import type { Offers } from '../repositories/offers.js';
import type { Repositories } from '../repositories/repositories.js';
import type { RepositoryOnBoard } from '../repositories/repository-on-board.js';
import type { Clock } from '../system/clock.js';
import { Headcount } from '../work/headcount.js';
import type { PlanGauge } from './plan-gauge.js';
import type { StartupChecks } from './startup-checks.js';
import type { Takeover } from './takeover.js';
import type { UsageRepository } from './usage.repository.js';

/** What the project's summary is made of. */
export interface ProjectParts {
  repositories: Pick<Repositories, 'ready' | 'notOnHold'>;
  /** Which of the others a repository may be that is new to the board. */
  offers: Pick<Offers, 'knownAs'>;
  /** The flows file as the developer knows it: `~/.t-flow/flows.yaml`. */
  flowsFile: string;
  /** Where it is on disk, as a whole path. */
  flowsPath: string;
  /** How many agents may run at once. */
  limit: number;
  /** What they may do without asking. */
  permissions: AgentPermissions;
  works: WorkRepository;
  usage: UsageRepository;
  plan: PlanGauge;
  heavy: Pick<HeavyTurns, 'count'>;
  checks: StartupChecks;
  takeover: Takeover;
  clock: Clock;
}

/**
 * The project as the app's frame shows it: the repository that is asked about, and what is true of
 * the whole board: how many agents run and queue, how much waits on the human, what was spent
 * today, how much of the plan is used, and what the server found when it started.
 */
export class ProjectSummary {
  private readonly startedAt: string;

  /** Made once, as the server starts. */
  constructor(private readonly parts: ProjectParts) {
    this.startedAt = parts.clock.timestamp();
  }

  /** `repository`: the one that is asked about. `null`: none is, or it is not said which. */
  now(repository: RepositoryOnBoard | null): Project {
    const { works, checks, takeover } = this.parts;
    const { ready, notOnHold } = this.parts.repositories;
    const { running, queued } = new Headcount(works.countByState(ready));
    const { needsYou } = new Headcount(works.countByState(notOnHold));
    return {
      repository: repository?.record.name ?? null,
      directory: repository?.record.root ?? null,
      baseBranch: repository?.tools.baseBranch.lastRead ?? null,
      flowsFile: this.parts.flowsFile,
      flowsPath: this.parts.flowsPath,
      version: VERSION,
      agents: { limit: this.parts.limit, running, queued },
      permissions: this.parts.permissions,
      trust: repository && this.trustIn(repository),
      needsYou,
      checks: checks.allWith(repository?.gitCheck ?? null),
      usageToday: this.usageToday(),
      planUsage: this.parts.plan.usage,
      heavy: this.parts.heavy.count,
      startedAt: this.startedAt,
      restored: takeover.restored,
    };
  }

  private trustIn(repository: RepositoryOnBoard): ProjectTrust {
    const knownAs = this.parts.offers.knownAs(repository);
    return knownAs === null ? repository.trust : { ...repository.trust, knownAs };
  }

  /** What every agent spent since midnight, here. */
  private usageToday(): Usage {
    const now = this.parts.clock.now();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const spent = this.parts.usage.since(midnight.toISOString());
    return { ...spent, costUsd: Math.round(spent.costUsd * 1_000_000) / 1_000_000 };
  }
}
