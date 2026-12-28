import { mkdir, realpath, rmdir } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { Refusal } from '../errors/refusal.js';
import { isFolder, isLink, isThere, readAsItLies } from '../system/what-is-there.js';
import { asDisksSeeIt } from '../text/free-id.js';
import { BranchName } from './branch-name.js';
import { onDisk } from './on-disk.js';
import { type ListedWorktree, NO_REPOSITORY, type Repository } from './repository.js';
import type { Claims, Workspace } from './workspace.js';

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
  /**
   * The files are there, and git has nothing of the worktree any more: the repository it was one of was
   * deleted. What git had of it may even belong to another worktree of the same name by now.
   */
  | 'cut-off'
  /** Something is there that is no worktree of this repository, or is its main checkout. */
  | 'not-ours';

/** Where a branch can be gone on from: it is here, or only as it was when it was pushed. */
export type BranchSource = 'here' | 'pushed';

/** The link that a worktree has in the place of a git folder: `gitdir: <what git has of it>`. */
const LINK = /^gitdir: (.+)$/m;
/** Far more than the path in one takes. */
const MOST_BYTES = 16 * 1024;

const NOTHING_CLAIMED: Claims = { branches: () => new Set(), worktrees: () => new Set() };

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
    private readonly claims: Claims = NOTHING_CLAIMED,
  ) {}

  /** Whether worktrees can be made here: git has them, and there is a commit to start from. */
  async ready(): Promise<boolean> {
    const git = this.repository.git;
    const listed = await git.attempt('worktree', 'list', '--porcelain');
    const head = await git.attempt('rev-parse', '--verify', '--quiet', 'HEAD');
    return listed.exitCode === 0 && head.exitCode === 0;
  }

  /**
   * The branch work with this title would get: the first of its name that no branch has yet, and no
   * other work. A branch may be gone whose work can still go on once it is there again.
   */
  async branchFor(title: string, issue: number | null): Promise<string> {
    const [taken, claimed] = [await this.repository.branches(), this.claims.branches()];
    const name = new BranchName(title, issue);
    for (let nth = 1; ; nth += 1) {
      const branch = name.nth(nth);
      if (!taken.has(branch) && !claimed.has(branch)) return branch;
    }
  }

  /** Makes the branch, from the commit that is checked out, and a worktree with it checked out. */
  make(order: WorkspaceOrder): Promise<Workspace> {
    return this.oneAtATime(async () => {
      const branch =
        order.branch === null
          ? await this.branchFor(order.title, order.issue)
          : await this.named(order.branch);
      return this.begun(branch);
    });
  }

  /** Where a branch can be gone on from. `null`: it is nowhere. */
  async sourceOf(branch: string): Promise<BranchSource | null> {
    if (await this.hasRef(`refs/heads/${branch}`)) return 'here';
    return (await this.hasRef(pushed(branch))) ? 'pushed' : null;
  }

  /**
   * Makes the worktree anew of work whose own is gone, with its branch checked out as that is here, or as
   * it was pushed. `null`: the branch is nowhere. `mayBegin`: nothing was ever done on it, so that it can
   * be made anew as well.
   *
   * What is left may be the only copy there is, so nothing is deleted and nothing written over: files that
   * still lie at a worktree's place stay there, and so does what git has of a worktree that is not there
   * now, which may be on a disk that comes back. An agent may have had any branch checked out in it, or none.
   */
  anew(gone: Workspace, mayBegin: boolean): Promise<Workspace | null> {
    return this.oneAtATime(async () => {
      const { branch, baseCommit } = gone;
      const source = await this.sourceOf(branch);
      if (source === null) return mayBegin ? this.begun(branch) : null;
      if (source === 'pushed') {
        const from = ['--track', '-b', branch];
        const worktree = await this.added(branch, gone.worktree, from, pushed(branch));
        return { branch, worktree, baseCommit };
      }
      const listed = await this.repository.worktrees();
      const onIt = listed.filter((had) => had.branch === branch);
      for (const { path } of onIt) {
        if (!(await this.isInUse(path))) continue;
        // It was made for this very work, by a server that was cut off before it could say so.
        if (areOne(path, gone.worktree) || (await this.isNobodys(path))) {
          return { branch, worktree: await onDisk(path), baseCommit };
        }
        throw new Refusal(
          'branch_exists',
          `The branch ${branch} is checked out in ${path}, and git has a branch in one worktree at a time.`,
        );
      }
      // git goes by its list: to it the branch is checked out there still, or in the middle of a rebase.
      const isStillListed =
        onIt.length > 0 || listed.some(({ path }) => areOne(path, gone.worktree));
      const though = isStillListed ? ['--force'] : [];
      const worktree = await this.added(branch, gone.worktree, though, branch);
      return { branch, worktree, baseCommit };
    });
  }

  /**
   * Finds a worktree again after its whole repository was moved from another place, and has git know it
   * where it is, and with it all others of the repository. `from`: the git folder as it was, or `null` when
   * nobody can say. Gives `null` when it is not there, or is not the one.
   */
  follow(worktree: string, from: string | null): Promise<string | null> {
    return this.oneAtATime(async () => {
      for (const place of this.placesAfterMoving(worktree, from)) {
        const isIt = from === null ? this.wasAt(worktree, place) : this.wasOneOf(from, place);
        if (!(await isIt)) continue;
        await this.repository.git.attemptChange('worktree', 'repair', place);
        if ((await this.fateOf(place)) === 'ours') return place;
      }
      return null;
    });
  }

  /** Where a worktree may be now: in the folder that was moved, or still where it was outside of that. */
  private placesAfterMoving(worktree: string, from: string | null): string[] {
    if (from === null) return [join(this.directory, basename(worktree))];
    const inside = relative(dirname(from), worktree);
    const along = isInside(inside) ? [join(dirname(this.repository.gitFolder), inside)] : [];
    return [...along, worktree];
  }

  /**
   * Takes a worktree back. Its branch stays, unless it is to be discarded and nothing was
   * committed on it: committed work is never lost. git takes back no worktree of another repository.
   */
  release(workspace: Workspace, discardBranch: boolean): Promise<void> {
    return this.oneAtATime(async () => {
      const git = this.repository.git;
      // This one alone. To prune would take what git has of any other that is not there now.
      await git.attemptChange('worktree', 'remove', '--force', workspace.worktree);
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
    const asked = ['--path-format=absolute', '--show-toplevel', '--absolute-git-dir'];
    const said = await this.repository.git.attempt('-C', worktree, 'rev-parse', ...asked);
    if (said.exitCode !== 0) {
      const leadsNowhere = NO_REPOSITORY.test(said.stderr) && (await linkOf(place)) !== null;
      return leadsNowhere ? 'cut-off' : 'not-ours';
    }
    const [top = '', kept = ''] = said.stdout.split('\n');
    if ((await onDisk(top)) !== place) return 'not-ours';
    if (!(await this.repository.sharesGitFolder(worktree))) return 'not-ours';
    // What git has of a worktree says where that is, and there it is no other.
    const itsPlace = await placeGitHas(kept);
    if (itsPlace === null) return 'not-ours';
    return (await onDisk(itsPlace)) === place ? 'ours' : 'cut-off';
  }

  /** Whether a path is where worktrees go. */
  async isUnder(path: string): Promise<boolean> {
    const [folder, place] = await Promise.all([onDisk(this.directory), onDisk(path)]);
    return isInside(relative(folder, place));
  }

  /** Whether a checkout is the worktree of an agent, and none that the developer works in. */
  async isAnAgents(path: string): Promise<boolean> {
    return (await this.isUnder(path)) || this.claims.worktrees().has(await onDisk(path));
  }

  /** Whether a worktree on git's list is really there, or is the main checkout. */
  private async isInUse(path: string): Promise<boolean> {
    const main = this.repository.mainCheckout;
    if (main !== null && (await onDisk(main)) === (await onDisk(path))) return true;
    return (await this.fateOf(path)) === 'ours';
  }

  /** Whether T-Flow made a worktree that no work on the board has. */
  private async isNobodys(path: string): Promise<boolean> {
    return (await this.isUnder(path)) && !this.claims.worktrees().has(await onDisk(path));
  }

  /**
   * Whether what is at a place is the worktree that this repository had at another, where there is none now.
   * Each has to say so of the other: the files there which one they are, and git where that one was.
   */
  private async wasAt(before: string, place: string): Promise<boolean> {
    if ((await isThere(before)) || !(await isFolder(place)) || (await isLink(place))) return false;
    const link = await linkOf(place);
    if (link === null) return false;
    const kept = join(this.repository.gitFolder, 'worktrees', basename(link));
    const known = await placeGitHas(kept);
    return known !== null && areOne(known, before);
  }

  /** Whether what is at a place is a worktree that this repository had when its git folder was `from`. */
  private async wasOneOf(from: string, place: string): Promise<boolean> {
    if (!(await isFolder(place)) || (await isLink(place))) return false;
    const link = await linkOf(place);
    if (link === null) return false;
    const folders = [from, this.repository.gitFolder].map((folder) => join(folder, 'worktrees'));
    return (
      folders.includes(dirname(link)) &&
      (await isFolder(join(this.repository.gitFolder, 'worktrees', basename(link))))
    );
  }

  private async hasRef(ref: string): Promise<boolean> {
    const found = await this.repository.git.attempt('rev-parse', '--verify', '--quiet', ref);
    return found.exitCode === 0;
  }

  /** Makes a branch from the commit that is checked out, and its worktree. */
  private async begun(branch: string): Promise<Workspace> {
    const baseCommit = await this.repository.headCommit();
    const worktree = await this.added(branch, null, ['-b', branch], baseCommit);
    return { branch, worktree, baseCommit };
  }

  /** Adds a worktree in a folder of its own, and gives where. `before`: where the work had one. */
  private async added(
    branch: string,
    before: string | null,
    how: readonly string[],
    from: string,
  ): Promise<string> {
    const listed = await this.repository.worktrees();
    const worktree = await this.freePath(branch, before, listed);
    // Nothing is there, though git still has one there on its list: that is taken off it by this.
    const isListed = listed.some(({ path }) => areOne(path, worktree));
    const though = isListed && !how.includes('--force') ? ['--force'] : [];
    try {
      await this.repository.git.thatFetches.change(
        'worktree',
        'add',
        '--quiet',
        ...though,
        ...how,
        '--',
        worktree,
        from,
      );
    } catch (error) {
      // The folder made for it goes again, if git put nothing in it.
      await rmdir(worktree).catch(() => undefined);
      throw error;
    }
    return worktree;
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
    if (this.claims.branches().has(branch)) {
      throw new Refusal('branch_exists', `Other work on the board has the branch ${branch}.`);
    }
    return branch;
  }

  /**
   * A folder for the worktree, named for its branch, that nothing is in yet. It is made here, which
   * only one can do: the settings may have the worktrees of several repositories go to one place. None
   * that other work had is taken, though it may not be there now: that work would be led to this one's.
   * Nor is one that git has a worktree at on no branch, or that is locked. git would forget that one, and
   * with it the only way to what was committed there.
   */
  private async freePath(
    branch: string,
    before: string | null,
    listed: readonly ListedWorktree[],
  ): Promise<string> {
    await mkdir(this.directory, { recursive: true });
    const wanted = join(await realpath(this.directory), branch.replaceAll('/', '-'));
    const claimed = this.claims.worktrees();
    const kept = new Set(
      listed
        .filter((had) => had.branch === null || had.isLocked)
        .map(({ path }) => asDisksSeeIt(path)),
    );
    for (let nth = 1; ; nth += 1) {
      const path = nth === 1 ? wanted : `${wanted}-${nth}`;
      if (kept.has(asDisksSeeIt(path)) || (claimed.has(path) && path !== before)) continue;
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

/** Whether two paths may be one: git goes on calling a place by the letters it was once made with. */
const areOne = (one: string, other: string) => asDisksSeeIt(one) === asDisksSeeIt(other);

/** A branch as it was when it was last pushed or fetched. */
const pushed = (branch: string) => `refs/remotes/origin/${branch}`;

/** Whether a path from a folder leads to something in it. */
function isInside(fromFolder: string): boolean {
  return fromFolder !== '' && !isAbsolute(fromFolder) && fromFolder.split(sep)[0] !== '..';
}

/** Where the link of a worktree leads: to what git has of it. `null`: there is no such link. */
async function linkOf(worktree: string): Promise<string | null> {
  const link = await readAsItLies(join(worktree, '.git'), MOST_BYTES);
  const path = link && LINK.exec(link.toString('utf8'))?.[1];
  return path ? resolve(worktree, path) : null;
}

/** Where a worktree is, by what git keeps of it in this folder. `null`: git has nothing of it there. */
async function placeGitHas(kept: string): Promise<string | null> {
  const known = await readAsItLies(join(kept, 'gitdir'), MOST_BYTES);
  return known && dirname(resolve(kept, known.toString('utf8').trim()));
}
