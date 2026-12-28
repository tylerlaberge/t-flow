import type { Migration } from './migration.js';

/**
 * A limit of the Claude plan that is reached holds every agent up. The hold is kept, one at most,
 * and with each piece of work whether its agent waits for the limit or tries again before it.
 */
export const planHold: Migration = {
  id: 5,
  name: 'plan-hold',
  sql: `
    ALTER TABLE work ADD COLUMN plan_limit TEXT;
    CREATE TABLE plan_hold (
      which TEXT,
      resets_at TEXT,
      until TEXT NOT NULL
    );
  `,
};
