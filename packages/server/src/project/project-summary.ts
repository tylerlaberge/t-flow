import { type AgentPermissions, type Project, type Usage, VERSION } from '@t-flow/contract';
import type { WorkRepository } from '../board/work.repository.js';
import type { HeavyTurns } from '../heavy/heavy-turns.js';
import type { Clock } from '../system/clock.js';
import type { TrustQuestion } from '../trust/trust-question.js';
import { Headcount } from '../work/headcount.js';
import type { BaseBranch } from '../workspace/base-branch.js';
import type { Repository } from '../workspace/repository.js';
import type { PlanGauge } from './plan-gauge.js';
import type { StartupChecks } from './startup-checks.js';
import type { Takeover } from './takeover.js';
import type { UsageRepository } from './usage.repository.js';

/** What the project's summary is made of. */
export interface ProjectParts {
  repository: Repository;
  baseBranch: BaseBranch;
  /** The flows file as the developer knows it: `~/.t-flow/flows.yaml`. */
  flowsFile: string;
  /** Where it is on disk, as a whole path. */
  flowsPath: string;
  /** How many agents may run at once. */
  limit: number;
  /** What they may do without asking. */
  permissions: AgentPermissions;
  question: Pick<TrustQuestion, 'state'>;
  works: WorkRepository;
  usage: UsageRepository;
  plan: PlanGauge;
  heavy: Pick<HeavyTurns, 'count'>;
  checks: StartupChecks;
  takeover: Takeover;
  clock: Clock;
}

/**
 * The project as the app's frame shows it: the repository, how many agents run and queue, how
 * much waits on the human, what was spent today, how much of the plan is used, and what the server
 * found when it started.
 */
export class ProjectSummary {
  private readonly startedAt: string;

  /** Made once, as the server starts. */
  constructor(private readonly parts: ProjectParts) {
    this.startedAt = parts.clock.timestamp();
  }

  now(): Project {
    const { repository, baseBranch, works, checks, takeover } = this.parts;
    const { running, queued, needsYou } = new Headcount(works.countByState());
    return {
      repository: repository.name,
      directory: repository.root,
      baseBranch: baseBranch.lastRead,
      flowsFile: this.parts.flowsFile,
      flowsPath: this.parts.flowsPath,
      version: VERSION,
      agents: { limit: this.parts.limit, running, queued },
      permissions: this.parts.permissions,
      trust: this.parts.question.state,
      needsYou,
      checks: checks.all,
      usageToday: this.usageToday(),
      planUsage: this.parts.plan.usage,
      heavy: this.parts.heavy.count,
      startedAt: this.startedAt,
      restored: takeover.restored,
    };
  }

  /** What every agent spent since midnight, here. */
  private usageToday(): Usage {
    const now = this.parts.clock.now();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const spent = this.parts.usage.since(midnight.toISOString());
    return { ...spent, costUsd: Math.round(spent.costUsd * 1_000_000) / 1_000_000 };
  }
}
