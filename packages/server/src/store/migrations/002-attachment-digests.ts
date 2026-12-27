import type { Migration } from './migration.js';

/**
 * Each kept file gets the digest of its bytes, so that the same file attached twice at one step
 * is told to be the same. Files kept before this have none.
 */
export const attachmentDigests: Migration = {
  id: 2,
  name: 'attachment-digests',
  sql: `
    ALTER TABLE attachments ADD COLUMN digest TEXT;
    ALTER TABLE uploads ADD COLUMN digest TEXT;
  `,
};
