import type { Migration } from './migration.js';

/**
 * Each piece of work gets how full its agent's context was when the agent last said it: the
 * tokens in it, and how many it can hold. Work added before this has neither.
 */
export const context: Migration = {
  id: 4,
  name: 'context',
  sql: `
    ALTER TABLE work ADD COLUMN context_tokens INTEGER;
    ALTER TABLE work ADD COLUMN context_window INTEGER;
  `,
};
