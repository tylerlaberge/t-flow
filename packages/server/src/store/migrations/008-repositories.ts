import type { Migration } from './migration.js';

/**
 * One board for every repository. It says which there are and where, each piece of work says which
 * it is in, and trust is in one copy of a repository: that at this place, with this mark in its git
 * folder. `board_taken` tells the board that a repository kept itself before, by the digest of its
 * file, once all of it is here. `board_to_check` says what has to be here then, until it was read
 * back from the disk and found to be so: only from then on may the old board be deleted.
 */
export const repositories: Migration = {
  id: 8,
  name: 'repositories',
  sql: `
    CREATE TABLE repositories (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      directory TEXT NOT NULL,
      git_folder TEXT NOT NULL,
      remote TEXT,
      board_taken TEXT,
      board_to_check TEXT
    );

    ALTER TABLE work ADD COLUMN repository TEXT NOT NULL DEFAULT '';

    DROP TABLE trust;
    CREATE TABLE trust (
      repository TEXT PRIMARY KEY REFERENCES repositories (id),
      git_folder TEXT NOT NULL,
      mark TEXT NOT NULL,
      given_at TEXT NOT NULL
    );
  `,
};
