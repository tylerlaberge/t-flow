import type { AgentPool } from '../agents/agent-pool.js';
import type { FileStore } from '../attachments/file-store.js';
import type { Log } from '../system/log.js';
import type { FollowUp } from '../work/follow-ups.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';

/**
 * Does what a saved move left to be done: tells the agents, takes worktrees back, throws files
 * away. One that fails is logged and the rest go on: the move itself is saved already.
 */
export class FollowThrough {
  constructor(
    private readonly agents: AgentPool,
    private readonly worktrees: WorktreeKeeper,
    private readonly files: FileStore,
    private readonly log: Log,
  ) {}

  async carryOut(followUps: readonly FollowUp[]): Promise<void> {
    for (const followUp of followUps) {
      try {
        await this.do(followUp);
      } catch (error) {
        this.log.error(`T-Flow could not follow a move through (${followUp.kind}).`, error);
      }
    }
  }

  private async do(followUp: FollowUp): Promise<void> {
    switch (followUp.kind) {
      case 'instruct':
      case 'tell':
      case 'answer':
      case 'interrupt':
      case 'dismiss':
        return this.agents.carryOut(followUp);
      case 'release-worktree':
        return this.worktrees.release(followUp.workspace, followUp.discardBranch);
      case 'discard-files':
        await Promise.all(followUp.files.map((id) => this.files.discard(id)));
        return;
      default: {
        const unknown: never = followUp;
        return unknown;
      }
    }
  }
}
