import type { Migration } from './migration.js';

/**
 * Forgets what a board that a repository once kept itself left on this one: which it was, what of it had
 * still to be read back, and that its agents had yet to hear where their files were. No such board is
 * taken in any more, and nothing reads the three columns.
 */
export const nothingOfOldBoards: Migration = {
  id: 10,
  name: 'nothing-of-old-boards',
  sql: `
    ALTER TABLE repositories DROP COLUMN board_taken;
    ALTER TABLE repositories DROP COLUMN board_to_check;
    ALTER TABLE work DROP COLUMN notice;
  `,
};
