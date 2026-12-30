import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { Workspace } from '../../../src/workspace/workspace.js';
import type { WorktreeKeeper } from '../../../src/workspace/worktree-keeper.js';
import { BoardByItself } from '../repositories/board-by-itself.js';

/** The worktrees that T-Flow was asked to make anew last, for a board by itself. */
export class MadeWorktrees {
  private made: (Workspace | null)[] | null = null;
  private keeper: WorktreeKeeper | null = null;

  constructor(private readonly world: TFlowWorld) {}

  private get board(): BoardByItself {
    return this.world.its(BoardByItself);
  }

  /**
   * Asks for the worktree of a piece of work, so many times at the same moment. What T-Flow refuses is for
   * the next step to say. `folder`: in the repository there, where it is not that of the work.
   */
  async anew(title: string, times = 1, folder: string | null = null): Promise<void> {
    this.made = null;
    const gone = await this.workspaceOf(title);
    const { repository } = await this.board.workNow(title);
    const on = folder === null ? await this.board.onBoard(repository) : this.board.openedIn(folder);
    const { worktrees } = on.tools;
    this.keeper = worktrees;
    await this.board.tries(async () => {
      this.made = await Promise.all(
        Array.from({ length: times }, () => worktrees.anew(gone, false)),
      );
    });
  }

  /** What came of each time. `null`: there was nothing to make it from. */
  get all(): (Workspace | null)[] {
    if (this.made === null) {
      throw new Error('T-Flow made no worktree anew.', { cause: this.board.refusal });
    }
    return this.made;
  }

  /** The one that was made. */
  get workspace(): Workspace {
    const [made] = this.all;
    if (!made) throw new Error('T-Flow had nothing to make the worktree from.');
    return made;
  }

  /** Takes it back, as when its work is done. */
  async takeBack(): Promise<void> {
    if (this.keeper === null) throw new Error('No step before this one makes a worktree anew.');
    await this.keeper.release(this.workspace, false);
  }

  /** The branch, the worktree and the first commit of work, as the board has them. */
  async workspaceOf(title: string): Promise<Workspace> {
    const { branch, worktree, baseCommit } = await this.board.workNow(title);
    if (branch === null || worktree === null || baseCommit === null) {
      throw new Error(`The work "${title}" has no worktree.`);
    }
    return { branch, worktree, baseCommit };
  }
}
