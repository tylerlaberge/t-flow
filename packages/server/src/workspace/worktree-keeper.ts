import { mkdir, realpath, rmdir } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { Refusal } from '../errors/refusal.js';
import { isThere } from '../system/what-is-there.js';
import { BranchName } from './branch-name.js';
import { onDisk } from './on-disk.js';
import type { Repository } from './repository.js';
import type { Workspace } from './workspace.js';

/** What new work asks for: a branch named for it, or the one the human names. */
export interface WorkspaceOrder {
  title: string;
  issue: number | null;
  branch: string | null;
}

/** What has become of the worktree a piece of work names. */
export type WorktreeFate =
  /** It is there, and a worktree of this repository. */
  | 'ours'
  /** Nothing is there. */
  | 'gone'
  /** Something is there that is no worktree of this repository, or is its main checkout. */
  | 'not-ours';

/**
 * Gives each piece of work a branch and a git worktree of its own, and takes them back when the
 * work is finished or removed. It does one thing in its repository at a time, since git locks
 * the repository's worktree list. Every repository has a keeper of its own, so that one that is slow
 * holds up no other.
 */
export class WorktreeKeeper {
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly repository: Repository,
    /** The folder worktrees go under. */
    readonly directory: string,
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
      try {
        const add = ['worktree', 'add', '--quiet', '-b', branch, worktree, baseCommit];
        await this.repository.git.change(...add);
      } catch (error) {
        // The folder made for it goes again, if git put nothing in it.
        await rmdir(worktree).catch(() => undefined);
        throw error;
      }
      return { branch, worktree, baseCommit };
    });
  }

  /**
   * Takes a worktree back. Its branch stays, unless it is to be discarded and nothing was
   * committed on it: committed work is never lost. git takes back no worktree of another repository.
   */
  release(workspace: Workspace, discardBranch: boolean): Promise<void> {
    return this.oneAtATime(async () => {
      const git = this.repository.git;
      await git.attemptChange('worktree', 'remove', '--force', workspace.worktree);
      await git.attempt('worktree', 'prune');
      if (!discardBranch) return;
      const tip = await git.attempt('rev-parse', '--verify', '--quiet', workspace.branch);
      if (tip.exitCode === 0 && tip.stdout.trim() === workspace.baseCommit) {
        await git.attempt('branch', '-D', workspace.branch);
      }
    });
  }

  /**
   * What is at the path of a worktree. An agent runs in whatever is there and is taken at its word
   * about the files in it, so what the board says is looked at before each agent starts.
   */
  async fateOf(worktree: string): Promise<WorktreeFate> {
    if (!(await isThere(worktree))) return 'gone';
    const [place, main] = await Promise.all([
      onDisk(worktree),
      this.repository.mainCheckout === null ? null : onDisk(this.repository.mainCheckout),
    ]);
    if (place === main) return 'not-ours';
    const top = await this.repository.git.attempt('-C', worktree, 'rev-parse', '--show-toplevel');
    if (top.exitCode !== 0 || (await onDisk(top.stdout.trim())) !== place) return 'not-ours';
    return (await this.repository.sharesGitFolder(worktree)) ? 'ours' : 'not-ours';
  }

  /** Whether a path is where worktrees go. */
  async isUnder(path: string): Promise<boolean> {
    const [folder, place] = await Promise.all([onDisk(this.directory), onDisk(path)]);
    const fromFolder = relative(folder, place);
    return fromFolder !== '' && !isAbsolute(fromFolder) && fromFolder.split(sep)[0] !== '..';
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

  /**
   * A folder for the worktree, named for its branch, that nothing is in yet. It is made here, which
   * only one can do: the settings may have the worktrees of several repositories go to one place.
   */
  private async freePath(branch: string): Promise<string> {
    await mkdir(this.directory, { recursive: true });
    const wanted = join(await realpath(this.directory), branch.replaceAll('/', '-'));
    for (let nth = 1; ; nth += 1) {
      const path = nth === 1 ? wanted : `${wanted}-${nth}`;
      if (await this.reserved(path)) return path;
    }
  }

  private async reserved(path: string): Promise<boolean> {
    try {
      await mkdir(path);
      return true;
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'EEXIST') return false;
      throw error;
    }
  }

  private oneAtATime<Result>(work: () => Promise<Result>): Promise<Result> {
    const result = this.last.then(work, work);
    this.last = result.catch(() => undefined);
    return result;
  }
}
