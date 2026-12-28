import type { Migration } from './migration.js';

/**
 * What queued work will tell its agent gets whether it holds words of someone else's, such as an
 * issue's. Work that was queued with an issue before this, and whose agent has not begun, does.
 */
export const outsideText: Migration = {
  id: 6,
  name: 'outside-text',
  sql: `
    ALTER TABLE work ADD COLUMN briefing_holds_outside_text INTEGER NOT NULL DEFAULT 0;
    UPDATE work SET briefing_holds_outside_text = 1
      WHERE briefing IS NOT NULL
        AND agent_reference IS NULL
        AND json_extract(source, '$.kind') = 'issue';
  `,
};
