import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import type { Database } from '../store/database.js';
import type { Clock } from '../system/clock.js';
import { inTimeOr } from '../system/in-time.js';
import type { InTurn } from '../system/in-turn.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import type { Offers } from './offers.js';
import type { Repositories } from './repositories.js';
import type { RepositoryOnBoard } from './repository-on-board.js';

/** How long a disk gets to have a mark written on it. */
const LEAVES_MARK_WITHIN_MS = 10_000;

/** What taking the human's answer works with. */
export interface AnswerParts {
  repositories: Repositories;
  offers: Offers;
  trusts: TrustRepository;
  works: Pick<WorkRepository, 'ofRepository' | 'keepWorktree'>;
  database: Pick<Database, 'transaction'>;
  /** Nothing else is done at the place of a repository while an answer about it is taken. */
  inTurn: InTurn;
  clock: Clock;
}

/**
 * Takes the human's answer about a repository: they trust it, as one of its own or as one of the board
 * that has come back. It is an answer about the copy that is there now, which gets a mark by which it is
 * known from any other that comes to its place.
 */
export class Answers {
  constructor(private readonly parts: AnswerParts) {}

  /** The human trusts the repository. Saying so again changes nothing. */
  trust(repository: RepositoryOnBoard): Promise<RepositoryOnBoard> {
    const { repositories, trusts, database } = this.parts;
    return this.inTurnFor(repository, async () => {
      if ((await this.foundThere(repository)) === 'ready') return repository;
      const { record } = repository;
      const before = trusts.find(repository.id);
      // One that was moved here still has the mark of the copy that was trusted: it is the same copy.
      const mark = before?.mark ?? (await this.markLeftIn(repository));
      const worktrees = await this.found(repository, repository, before?.gitFolder ?? null);
      repositories.mustBeOnBoard(repository);
      if (repository.record.gitFolder !== record.gitFolder) this.refuseChanged();
      database.transaction(() => this.keep(repository.id, record.gitFolder, mark, worktrees));
      await repositories.lookAt(repository);
      return repository;
    });
  }

  /**
   * The human trusts a new copy, and says that it is the repository `as` of the board, come back. That is
   * believed only of the one T-Flow named to them for this very copy, so all that has it be named is
   * looked at once more. Then that repository is at this place: its work, its files and its agents'
   * sessions are here from now on, and the new one is on the board no more.
   */
  trustAs(newcomer: RepositoryOnBoard, as: string): Promise<RepositoryOnBoard> {
    const { repositories, offers, trusts } = this.parts;
    return this.inTurnFor(newcomer, async () => {
      await this.foundThere(newcomer);
      await this.readAnew(newcomer);
      const known = offers.of(newcomer);
      if (known?.id !== as) {
        throw new Refusal(
          'invalid_input',
          `T-Flow does not take this repository for "${as}". Trust it as one of its own, or not at all.`,
        );
      }
      const { record } = known;
      const found = await repositories.lookAt(known);
      if (found !== 'not-there' || known.mayOnlyBeSlow) this.refuseChanged();
      const mark = await this.markLeftIn(newcomer);
      const from = trusts.find(known.id)?.gitFolder ?? record.gitFolder;
      const worktrees = await this.found(known, newcomer, from);
      // From here to the end nothing else can happen, and it may have until now.
      if (offers.of(newcomer) !== known || known.record !== record) this.refuseChanged();
      repositories.putInPlaceOf(newcomer, known, () =>
        this.keep(known.id, newcomer.record.gitFolder, mark, worktrees),
      );
      await repositories.lookAt(known);
      await Promise.all([known.checkGit(), known.readAnew()]);
      return known;
    });
  }

  /** One answer at a time for a place, and none while T-Flow is being opened there. */
  private inTurnFor<Result>(
    repository: RepositoryOnBoard,
    answered: () => Promise<Result>,
  ): Promise<Result> {
    return this.parts.inTurn.do(repository.record.gitFolder, async () => {
      this.parts.repositories.mustBeOnBoard(repository);
      return answered();
    });
  }

  private async foundThere(repository: RepositoryOnBoard) {
    const found = await this.parts.repositories.lookAt(repository);
    this.parts.repositories.refuseGone(repository, found);
    return found;
  }

  /** What the copy says of itself now: it may not be the one that was opened. */
  private async readAnew(newcomer: RepositoryOnBoard): Promise<void> {
    const { repositories } = this.parts;
    const now = await newcomer.tools.repository.again();
    if (now?.gitFolder !== newcomer.record.gitFolder) throw repositories.notThere(newcomer);
    repositories.update(newcomer, now);
  }

  private async markLeftIn(repository: RepositoryOnBoard): Promise<string> {
    const mark = await inTimeOr(repository.state.leaveMark(), LEAVES_MARK_WITHIN_MS, null);
    // A mark that is left later is of no use: only one that is kept here says that it is trusted.
    if (mark === null) throw this.parts.repositories.notThere(repository);
    return mark;
  }

  /**
   * Finds the worktrees again that came along when a whole folder was moved, and has git know them where
   * they are. `from`: the git folder that they were of. `null`: it was never trusted here, and came with
   * the board of an earlier version, which may have been moved since that was at work there. The work of
   * any other says itself what is gone.
   */
  private async found(
    known: RepositoryOnBoard,
    here: RepositoryOnBoard,
    from: string | null,
  ): Promise<Map<string, string>> {
    const found = new Map<string, string>();
    if (here.record.gitFolder === from) return found;
    for (const { id, worktree } of this.parts.works.ofRepository(known.id)) {
      const place = worktree && (await here.tools.worktrees.follow(worktree, from));
      if (place) found.set(id, place);
    }
    return found;
  }

  private keep(
    id: string,
    gitFolder: string,
    mark: string,
    worktrees: ReadonlyMap<string, string>,
  ): void {
    const { trusts, works, clock } = this.parts;
    trusts.keep(id, { gitFolder, mark }, clock.timestamp());
    for (const [work, worktree] of worktrees) works.keepWorktree(work, worktree);
  }

  private refuseChanged(): never {
    throw new Refusal(
      'invalid_input',
      'This is not as it was when T-Flow asked. Look at the question once more.',
    );
  }
}
