import type { StateFolder } from '../server/state-folder.js';
import { Database } from '../store/database.js';
import type { Commands } from '../system/commands.js';
import type { Repository } from '../workspace/repository.js';
import { toldOf } from './cannot-take-board.js';
import { lookFirst } from './first-look.js';
import { refuseIfNotOurs } from './old-schema.js';

/**
 * The trust that a version of T-Flow was given which kept a board in the repository. It asked about
 * the flows and the settings in the checkout as well, so they are the developer's word there. The
 * question of today says nothing of them, so trust given since does not count.
 */
export class TrustFromBefore {
  constructor(
    private readonly folder: StateFolder,
    private readonly commands: Commands,
  ) {}

  /**
   * Whether it covers this checkout, of the repository whose git folder is at that place. It does not
   * without a board, and one that is not to be had is refused right here: nothing may come of what it
   * says. A folder that is no checkout but for its own word is not covered either.
   */
  async covers(checkout: Pick<Repository, 'gitFolder' | 'isListed'>): Promise<boolean> {
    if (!(await this.folder.hasBoard())) return false;
    try {
      await this.folder.refuseLinks();
      await lookFirst(this.commands, this.folder);
      const board = new Database(this.folder.database, { readOnly: true });
      try {
        refuseIfNotOurs(board);
        const trusted = 'SELECT 1 FROM trust WHERE git_folder = ?';
        // The first versions did not ask, and have no place for an answer.
        if (!board.has('trust') || board.first(trusted, checkout.gitFolder) === undefined) {
          return false;
        }
      } finally {
        board.close();
      }
      return await checkout.isListed();
    } catch (error) {
      throw toldOf(error);
    }
  }
}
