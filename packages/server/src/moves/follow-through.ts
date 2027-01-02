import type { AgentPool } from '../agents/agent-pool.js';
import type { FileStore } from '../attachments/file-store.js';
import type { Repositories } from '../repositories/repositories.js';
import type { RepositoryOnBoard } from '../repositories/repository-on-board.js';
import { inTimeOr } from '../system/in-time.js';
import type { Log } from '../system/log.js';
import type { FollowUp, FollowUps } from '../work/follow-ups.js';

/** How long whoever asked for a move waits for what it set off in other repositories than theirs. */
const OTHERS_WITHIN_MS = 5_000;

/**
 * Does what a saved move left to be done: tells the agents, takes worktrees back, throws files
 * away. One that fails is logged and the rest go on: the move itself is saved already. Each
 * repository has its own done by itself, so that one that is slow holds up no other.
 */
export class FollowThrough {
  constructor(
    private readonly agents: Pick<AgentPool, 'carryOut' | 'putOff'>,
    private readonly repositories: Pick<Repositories, 'find' | 'isReady'>,
    private readonly files: Pick<FileStore, 'discard'>,
    private readonly log: Log,
  ) {}

  /** Whoever waits for this waits for the first repository, and for the others only so long. */
  async carryOut(moves: ReadonlyMap<string, FollowUps>): Promise<void> {
    const [first, ...others] = [...moves].map(([repository, followUps]) =>
      this.doIn(repository, followUps.all),
    );
    await Promise.all([first, inTimeOr(Promise.all(others), OTHERS_WITHIN_MS, null)]);
  }

  /** Ends the agents of these pieces of work, and changes nothing about the work itself. */
  async letGo(works: readonly string[]): Promise<void> {
    await Promise.all(works.map((work) => this.agents.carryOut({ kind: 'dismiss', work })));
  }

  private async doIn(repository: string, followUps: readonly FollowUp[]): Promise<void> {
    if (followUps.length === 0) return;
    const isReady = await this.repositories.isReady(repository);
    const place = isReady ? (this.repositories.find(repository) ?? null) : null;
    for (const followUp of followUps) {
      try {
        await this.do(followUp, repository, place);
      } catch (error) {
        const { kind, work } = followUp;
        this.log.error(`T-Flow could not follow a move through (${kind}).`, error, work);
      }
    }
  }

  /**
   * `place`: the repository, or `null` when no agent may run in it now. What an agent was to be told
   * is put off then: its work is taken up with it once the repository is there again.
   */
  private async do(
    followUp: FollowUp,
    repository: string,
    place: RepositoryOnBoard | null,
  ): Promise<void> {
    switch (followUp.kind) {
      case 'instruct':
      case 'tell':
      case 'answer':
        return place === null ? this.agents.putOff(followUp) : this.agents.carryOut(followUp);
      case 'interrupt':
      case 'dismiss':
        return this.agents.carryOut(followUp);
      case 'release-worktree':
        await place?.tools.worktrees.release(followUp.workspace, followUp.discardBranch);
        return;
      case 'discard-files':
        await Promise.all(followUp.files.map((id) => this.files.discard(id, repository)));
        return;
      default: {
        const unknown: never = followUp;
        return unknown;
      }
    }
  }
}
