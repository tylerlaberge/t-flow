import type { Repositories } from '../repositories/repositories.js';
import type { RepositoryOnBoard } from '../repositories/repository-on-board.js';
import { leadToTheSame } from '../workspace/remote-address.js';
import type { RepositoryThere } from './sites/site.js';

/** Finds the repository of a link on the board. */
export class LinkedRepositories {
  constructor(private readonly repositories: Pick<Repositories, 'all'>) {}

  /**
   * Those on the board that it is, in the order of the board: one that was cloned twice is there twice. It
   * is known by any of its remotes, since the issues of a fork are mostly in the repository it came from.
   */
  async find({ address }: RepositoryThere): Promise<RepositoryOnBoard[]> {
    const { all } = this.repositories;
    const areIt = await Promise.all(all.map((known) => this.hasRemote(known, address)));
    return all.filter((_, at) => areIt[at]);
  }

  private async hasRemote(known: RepositoryOnBoard, address: string): Promise<boolean> {
    const from = known.record.root;
    const remotes = await known.remotes();
    return remotes.some((remote) => leadToTheSame({ address: remote, from }, { address, from }));
  }
}
