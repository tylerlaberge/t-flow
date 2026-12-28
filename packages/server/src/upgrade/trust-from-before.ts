import { existsSync } from 'node:fs';
import type { StateFolder } from '../server/state-folder.js';
import { Database } from '../store/database.js';

/**
 * The trust that a version of T-Flow was given which kept a board in the repository. It asked about
 * the flows and the settings in the checkout as well, so they are the developer's word there. The
 * question of today says nothing of them, so trust given since does not count.
 */
export class TrustFromBefore {
  constructor(private readonly folder: StateFolder) {}

  /**
   * Whether it covers the repository whose git folder is at this place. A board that cannot be read
   * covers nothing: what is wrong with it is told where it is to be moved.
   */
  covers(gitFolder: string): boolean {
    if (!existsSync(this.folder.database)) return false;
    try {
      const board = new Database(this.folder.database, { readOnly: true });
      try {
        return (
          board.has('trust') &&
          // One of today says which repository it is in, and is none of an earlier version's.
          !board.has('repositories') &&
          board.first('SELECT 1 FROM trust WHERE git_folder = ?', gitFolder) !== undefined
        );
      } finally {
        board.close();
      }
    } catch {
      return false;
    }
  }
}
