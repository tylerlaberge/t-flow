import type { Migration } from './migration.js';

/**
 * Each piece of work gets the model that was picked for it, and the one its agent last said it
 * runs with. Work added before this has neither.
 */
export const models: Migration = {
  id: 3,
  name: 'models',
  sql: `
    ALTER TABLE work ADD COLUMN model_picked TEXT;
    ALTER TABLE work ADD COLUMN model_running TEXT;
  `,
};
