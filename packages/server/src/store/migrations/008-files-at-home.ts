import type { Migration } from './migration.js';

/**
 * Marks the board as one of a version that reads flows and settings in the developer's home folder.
 * On a board without this mark, the human's trust in the repository was trust in the flows and the
 * settings of its checkout as well: see `TrustFromBefore`. No table changes.
 */
export const filesAtHome: Migration = {
  id: 8,
  name: 'files-at-home',
  sql: '',
};
