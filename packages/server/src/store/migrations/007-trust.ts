import type { Migration } from './migration.js';

/**
 * That the human trusts this repository, and since when: one row, once they said so. It is trust
 * in the repository at one place on the disk, so a copy of the folder does not carry it along.
 */
export const trust: Migration = {
  id: 7,
  name: 'trust',
  sql: `
    CREATE TABLE trust (
      git_folder TEXT PRIMARY KEY,
      given_at TEXT NOT NULL
    );
  `,
};
