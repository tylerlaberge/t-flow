import { existsSync } from 'node:fs';
import { Database } from '../store/database.js';
import { filesAtHome } from '../store/migrations/008-files-at-home.js';
import { TrustRepository } from './trust.repository.js';

/**
 * The trust that a version of T-Flow was given which still read flows and settings in the checkout.
 * It asked about those files too, so they are the developer's word there. Trust given since says
 * nothing of them, and neither does a board that this version has had in hand.
 */
export class TrustFromBefore {
  constructor(
    /** The database of the repository's board, which is looked at and not changed. */
    private readonly boardFile: string,
  ) {}

  /** Whether it covers the repository whose git folder is at this place. */
  covers(gitFolder: string): boolean {
    if (!existsSync(this.boardFile)) return false;
    const board = new Database(this.boardFile, { readOnly: true });
    try {
      if (board.hasHad(filesAtHome)) return false;
      const trusts = new TrustRepository(board);
      return trusts.isKept && trusts.has(gitFolder);
    } finally {
      board.close();
    }
  }
}
