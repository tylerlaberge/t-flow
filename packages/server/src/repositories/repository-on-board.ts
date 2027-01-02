import type {
  Brought,
  KnownRepository,
  ProjectTrust,
  RepositoryStanding,
  StartupCheck,
} from '@t-flow/contract';
import { StateFolder } from '../server/state-folder.js';
import { inTimeOr } from '../system/in-time.js';
import { isFolder } from '../system/what-is-there.js';
import type { Inventory } from '../trust/inventory.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import type { BaseBranch } from '../workspace/base-branch.js';
import { onDisk } from '../workspace/on-disk.js';
import type { Repository } from '../workspace/repository.js';
import type { WorktreeKeeper } from '../workspace/worktree-keeper.js';
import type { RepositoryRecord } from './register.repository.js';

/** How long a disk gets to say whether a repository is on it. Nothing is done meanwhile on one that does not. */
const ANSWERS_WITHIN_MS = 2_000;
/** How long whoever wants to be shown a repository waits for what is read of it. */
const READS_WITHIN_MS = 5_000;
/** How long a disk may be silent before what is on it is taken to be gone, and its agents let go. */
const SILENT_FOR_MS = 60_000;
/** A little more than there is between two looks at a repository, while T-Flow runs. */
const MOST_BETWEEN_LOOKS_MS = 20_000;

/** What T-Flow does things in a repository with. */
export interface RepositoryTools {
  repository: Repository;
  worktrees: WorktreeKeeper;
  baseBranch: BaseBranch;
  inventory: Inventory;
}

/**
 * One repository of the board: what is kept of it, how it stands, and what T-Flow works in it with.
 * How it stands is what was found when it was last looked at. It is looked at again before anything
 * is done in it, since a folder can go at any moment.
 */
export class RepositoryOnBoard {
  /** How it stood when it was last looked at. */
  standing: RepositoryStanding = 'not-there';
  /** Whether worktrees can be made in it, as was found last. */
  private canHaveWorktrees = true;
  private brought: Brought | null = null;
  /** `null`, once it is known: the disk answered with an error, which says nothing of the repository. */
  private looking: Promise<RepositoryStanding | null> | null = null;
  /** Since its disk last answered: for how long it was seen to be silent, and when that was last seen. */
  private silence: { for: number; seenAt: number } | null = null;

  constructor(
    private kept: RepositoryRecord,
    private equipped: RepositoryTools,
    private readonly equip: (record: RepositoryRecord) => RepositoryTools,
    private readonly trusts: Pick<TrustRepository, 'find'>,
  ) {}

  get id(): string {
    return this.kept.id;
  }

  get record(): RepositoryRecord {
    return this.kept;
  }

  get tools(): RepositoryTools {
    return this.equipped;
  }

  /** Where T-Flow leaves its mark in it. */
  get state(): StateFolder {
    return new StateFolder(this.kept.gitFolder);
  }

  get shown(): KnownRepository {
    const { id, name, root } = this.kept;
    return { id, name, directory: root, standing: this.standing };
  }

  /** Whether the human trusts it, with what it brings for them to judge while they have not said. */
  get trust(): ProjectTrust {
    const isGiven = this.isTrusted;
    return { isGiven, brings: isGiven ? null : this.brought };
  }

  /** Whether the human trusts it where it is. One that was moved is still to be trusted there. */
  private get isTrusted(): boolean {
    return this.trusts.find(this.id)?.gitFolder === this.kept.gitFolder;
  }

  /** It is called something else now, is seen from another of its checkouts, or is at another place. */
  isNow(record: RepositoryRecord): void {
    const isElsewhere = record.gitFolder !== this.kept.gitFolder;
    this.kept = record;
    this.equipped = this.equip(record);
    if (!isElsewhere) return;
    // Nothing that was found at the other place is true of this one.
    this.looking = null;
    this.silence = null;
    this.brought = null;
  }

  /** Looks how it stands, and changes nothing. A disk that does not answer is asked once at a time. */
  async look(): Promise<RepositoryStanding> {
    const { gitFolder } = this.kept;
    const found = await inTimeOr(this.looking ?? this.lookNow(), ANSWERS_WITHIN_MS, null);
    if (this.kept.gitFolder !== gitFolder) return this.look();
    if (found !== null) return found;
    this.isSilent();
    return 'not-there';
  }

  /**
   * The disk gave no answer once more. Between two looks only so much is counted: while a machine sleeps
   * nobody looks and nothing is silent, and the clock of a Mac goes on all the same.
   */
  private isSilent(): void {
    const now = performance.now();
    const { for: before, seenAt } = this.silence ?? { for: 0, seenAt: now };
    this.silence = { for: before + Math.min(now - seenAt, MOST_BETWEEN_LOOKS_MS), seenAt: now };
  }

  private lookNow(): Promise<RepositoryStanding | null> {
    const looking: Promise<RepositoryStanding | null> = this.find()
      .then((found) => {
        if (this.looking === looking) this.silence = null;
        return found;
      })
      .catch(() => null)
      .finally(() => {
        if (this.looking === looking) this.looking = null;
      });
    this.looking = looking;
    return looking;
  }

  /** True while its disk has not answered, and may only be slow: nothing is known of it then. */
  get mayOnlyBeSlow(): boolean {
    return this.silence !== null && this.silence.for < SILENT_FOR_MS;
  }

  /**
   * Whether agents can work in it, as was found when it was opened or the server started. Where they cannot,
   * it is asked again whenever the repository is shown: all that it takes is a first commit.
   */
  get gitCheck(): StartupCheck {
    return this.canHaveWorktrees
      ? { id: 'git', ok: true, text: 'git worktrees ready' }
      : { id: 'git', ok: false, text: 'git worktrees need a first commit in this repository' };
  }

  /** Checks anew whether worktrees can be made in it. */
  async checkGit(): Promise<void> {
    await this.read(async () => {
      this.canHaveWorktrees = await this.tools.worktrees.ready();
    });
  }

  /**
   * Reads anew what is shown of it and may have changed: the branch that is checked out, and what it
   * brings, for as long as the human has not said that they trust it. So is whether worktrees can be made in
   * it, where they could not.
   */
  async readAnew(): Promise<void> {
    const { baseBranch, inventory } = this.tools;
    await Promise.all([
      this.canHaveWorktrees ? undefined : this.checkGit(),
      this.read(() => baseBranch.read()),
      this.read(async () => {
        this.brought = this.trust.isGiven ? null : await inventory.take();
      }),
    ]);
  }

  /**
   * The addresses of its remotes: all that it has now, or the one it was last seen with while its disk
   * does not say. Nobody waits for a disk that was silent just now.
   */
  async remotes(): Promise<string[]> {
    const { remote } = this.kept;
    let found = remote === null ? [] : [remote];
    if (this.standing === 'not-there' || this.mayOnlyBeSlow) return found;
    await this.read(async () => {
      found = await this.tools.repository.remotes();
    });
    return found;
  }

  /** Reads something to show, if that can be done soon. What was read before is shown otherwise. */
  private async read(it: () => Promise<unknown>): Promise<void> {
    if ((await this.look()) === 'not-there') return;
    await inTimeOr(
      it().catch(() => null),
      READS_WITHIN_MS,
      null,
    );
  }

  /**
   * A copy that was trusted is there when the one at its place has the mark that was left in it. A
   * new clone at the same place has none, and is another copy.
   */
  private async find(): Promise<RepositoryStanding> {
    const { kept } = this;
    if (!(await this.isTheCopyAtItsPlace())) return 'not-there';
    if (!(await isFolder(kept.root))) {
      // Only the checkout it was seen from is gone.
      const root = await this.anotherCheckout();
      if (root === null) return 'not-there';
      if (this.kept === kept) this.isNow({ ...kept, root });
    }
    return this.isTrusted ? 'ready' : 'not-trusted';
  }

  /**
   * Another checkout to see it from: the one it was made with, or any that git lists and the developer
   * works in. A bare repository has only those. `null`: there is none.
   */
  private async anotherCheckout(): Promise<string | null> {
    const { repository, worktrees } = this.equipped;
    const main = repository.mainCheckout;
    if (main !== null && (await isFolder(main))) return main;
    const listed = await repository.seenFrom(repository.gitFolder).worktrees();
    for (const { path } of listed) {
      if (path === repository.gitFolder || !(await isFolder(path))) continue;
      if (!(await worktrees.isAnAgents(path))) return onDisk(path);
    }
    return null;
  }

  /** Whether what is at its place is the copy that is meant: the trusted one, if any was trusted. */
  async isTheCopyAtItsPlace(): Promise<boolean> {
    if (!(await isFolder(this.kept.gitFolder))) return false;
    const trusted = this.trusts.find(this.id);
    return trusted === null || trusted.mark === (await this.state.mark());
  }
}
