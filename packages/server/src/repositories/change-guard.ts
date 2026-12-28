import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import type { Repositories } from './repositories.js';

/** What a request that changes something is about, which says which repository has to allow it. */
export type ChangeAbout =
  /** The piece of work that its address names: agents may run in the work's repository now. */
  | 'work'
  /** The same work, to be taken off the board: that much is done for a repository that is gone. */
  | 'work-to-remove'
  /** The repository that it names, or the only one there is: agents may run in it now. */
  | 'repository'
  /** Nothing of a repository's. It is refused only where all there is, is one not trusted yet. */
  | 'anywhere'
  /** Something that its route sees to by itself, which says there how. */
  | 'seen-to-by-the-route';

/** What of a request says what it is about. */
export interface ChangeAsked {
  /** The id of the work in its address. */
  work: string | undefined;
  /** The id of the repository it names. */
  repository: string | undefined;
}

/**
 * Stands in front of everything that changes something. A change is made in one repository, and only
 * if that very one is there and the human trusts it, whatever is true of the others. It is looked at
 * each time, since a folder can go, or another come to its place, at any moment.
 */
export class ChangeGuard {
  constructor(
    private readonly repositories: Repositories,
    private readonly works: Pick<WorkRepository, 'find'>,
  ) {}

  /** Refuses, or lets the change be made. */
  async check(about: ChangeAbout, asked: ChangeAsked): Promise<void> {
    switch (about) {
      case 'work':
        return this.repositories.mustBeReady(this.repositoryOf(asked.work));
      case 'work-to-remove': {
        const repository = this.repositoryOf(asked.work);
        return this.repositories.refuseUntrusted(await this.repositories.lookAt(repository));
      }
      case 'repository':
        return this.repositories.mustBeReady(this.repositories.named(asked.repository));
      case 'anywhere':
        return this.repositories.refuseWhileNoneIsTrusted();
      case 'seen-to-by-the-route':
        return;
      default: {
        const unknown: never = about;
        return unknown;
      }
    }
  }

  private repositoryOf(id: string | undefined) {
    const work = id === undefined ? undefined : this.works.find(id);
    if (!work) throw new Refusal('not_found', `There is no work "${id}".`);
    return this.repositories.of(work);
  }
}
