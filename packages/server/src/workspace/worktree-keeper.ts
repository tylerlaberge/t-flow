import { access, mkdir, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { Refusal } from '../errors/refusal.js';
import { BranchName } from './branch-name.js';
import type { Repository } from './repository.js';
import type { Workspace } from './workspace.js';

/** What new work asks for: a branch named for it, or the one the human names. */
export interface WorkspaceOrder {
  title: string;
  issue: number | null;
  branch: string | null;
}

/**
 * Gives each piece of work a branch and a git worktree of its own, and takes them back when the
 * work is finished or removed. It does one thing in the repository at a time, since git locks
 * its worktree list.
 */
export class WorktreeKeeper {
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly repository: Repository,
    /** The folder worktrees go under. */
    private readonly directory: string,
  ) {}

  /** Whether worktrees can be made here: git has them, and there is a commit to start from. */
  async ready(): Promise<boolean> {
    const git = this.repository.git;
    const listed = await git.attempt('worktree', 'list', '--porcelain');
    const head = await git.attempt('rev-parse', '--verify', '--quiet', 'HEAD');
    return listed.exitCode === 0 && head.exitCode === 0;
  }

  /** The branch work with this title would get: the first of its name that no branch has yet. */
  async branchFor(title: string, issue: number | null): Promise<string> {
    const taken = await this.repository.branches();
    const name = new BranchName(title, issue);
    for (let nth = 1; ; nth += 1) {
      if (!taken.has(name.nth(nth))) return name.nth(nth);
    }
  }

  /** Makes the branch, from the commit that is checked out, and a worktree with it checked out. */
  make(order: WorkspaceOrder): Promise<Workspace> {
    return this.oneAtATime(async () => {
      const branch =
        order.branch === null
          ? await this.branchFor(order.title, order.issue)
          : await this.named(order.branch);
      const baseCommit = await this.repository.headCommit();
      const worktree = await this.freePath(branch);
      // The files of a partial clone are fetched as they are needed, and here all of them are.
      await this.repository.git.thatFetches.read(
        'worktree',
        'add',
        '--quiet',
        '-b',
        branch,
        worktree,
        baseCommit,
      );
      return { branch, worktree, baseCommit };
    });
  }

  /**
   * Takes a worktree back. Its branch stays, unless it is to be discarded and nothing was
   * committed on it: committed work is never lost.
   */
  release(workspace: Workspace, discardBranch: boolean): Promise<void> {
    return this.oneAtATime(async () => {
      const git = this.repository.git;
      await git.attempt('worktree', 'remove', '--force', workspace.worktree);
      await git.attempt('worktree', 'prune');
      if (!discardBranch) return;
      const tip = await git.attempt('rev-parse', '--verify', '--quiet', workspace.branch);
      if (tip.exitCode === 0 && tip.stdout.trim() === workspace.baseCommit) {
        await git.attempt('branch', '-D', workspace.branch);
      }
    });
  }

  /** A branch the human named: it must be a name git takes, and not exist yet. */
  private async named(branch: string): Promise<string> {
    const valid = await this.repository.git.attempt('check-ref-format', '--branch', branch);
    if (valid.exitCode !== 0) {
      throw new Refusal('invalid_input', `"${branch}" is not a name git takes for a branch.`);
    }
    if ((await this.repository.branches()).has(branch)) {
      throw new Refusal('branch_exists', `A branch named ${branch} exists already.`);
    }
    return branch;
  }

  /** A folder for the worktree, named for its branch, that nothing is in yet. */
  private async freePath(branch: string): Promise<string> {
    await mkdir(this.directory, { recursive: true });
    const wanted = join(await realpath(this.directory), branch.replaceAll('/', '-'));
    for (let nth = 1; ; nth += 1) {
      const path = nth === 1 ? wanted : `${wanted}-${nth}`;
      if (!(await this.exists(path))) return path;
    }
  }

  private async exists(path: string): Promise<boolean> {
    try {
      await access(path);
      return true;
    } catch {
      return false;
    }
  }

  private oneAtATime<Result>(work: () => Promise<Result>): Promise<Result> {
    const result = this.last.then(work, work);
    this.last = result.catch(() => undefined);
    return result;
  }
}
