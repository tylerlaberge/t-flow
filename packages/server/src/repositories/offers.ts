import type { KnownAs } from '@t-flow/contract';
import type { WorkRepository } from '../board/work.repository.js';
import type { TrustRepository } from '../trust/trust.repository.js';
import { leadToTheSame } from '../workspace/remote-address.js';
import type { Repositories } from './repositories.js';
import type { RepositoryOnBoard } from './repository-on-board.js';

/**
 * Says of a repository that is new to the board which of the others it may be, come back in a new copy.
 * That is one the human trusted whose own copy is gone, and that has the same remote, or, where neither
 * has one, was at the same place. Anybody can make a repository look like that, so it is a question for
 * the human and nothing more: until they answer, nothing of the other one is touched.
 */
export class Offers {
  constructor(
    private readonly repositories: Pick<Repositories, 'all'>,
    private readonly trusts: Pick<TrustRepository, 'find'>,
    private readonly works: Pick<WorkRepository, 'ofRepository' | 'unfinished'>,
  ) {}

  /** What the human is told of the one that this may be. */
  knownAs(newcomer: RepositoryOnBoard): KnownAs | null {
    const known = this.of(newcomer);
    if (known === null) return null;
    const { id, name, root: directory } = known.record;
    return { id, name, directory, unfinished: this.unfinishedOf(known) };
  }

  /**
   * The one that this may be. Of several it is one that was at the same place, if any was. Of those it
   * is the one with the most unfinished work, or the last that T-Flow was opened in.
   */
  of(newcomer: RepositoryOnBoard): RepositoryOnBoard | null {
    if (newcomer.standing !== 'not-trusted' || !this.isBlank(newcomer)) return null;
    const { gitFolder } = newcomer.record;
    const all = this.repositories.all.filter((known) => this.mayBe(known, newcomer));
    const here = all.filter((known) => known.record.gitFolder === gitFolder);
    const [first, ...others] = here.length > 0 ? here : all;
    if (first === undefined) return null;
    return others.reduce(
      (most, known) => (this.unfinishedOf(known) >= this.unfinishedOf(most) ? known : most),
      first,
    );
  }

  /** Whether a repository has nothing of its own yet: no trust, no work, and no board that came with it. */
  isBlank({ id, record }: RepositoryOnBoard): boolean {
    return (
      this.trusts.find(id) === null &&
      record.boardTaken === null &&
      this.works.ofRepository(id).length === 0
    );
  }

  private mayBe(known: RepositoryOnBoard, newcomer: RepositoryOnBoard): boolean {
    // One that was never trusted may be a stranger's, and what waits there for an agent is their word.
    if (this.trusts.find(known.id) === null) return false;
    if (known.standing !== 'not-there' || known.mayOnlyBeSlow) return false;
    const [had, has] = [known.record, newcomer.record];
    if (had.remote === null || has.remote === null) {
      return had.remote === has.remote && had.gitFolder === has.gitFolder;
    }
    return leadToTheSame(
      { address: had.remote, from: had.root },
      { address: has.remote, from: has.root },
    );
  }

  private unfinishedOf({ id }: RepositoryOnBoard): number {
    return this.works.unfinished([id]).length;
  }
}
