import { workAndItsSession } from './001-work-and-its-session.js';
import { attachmentDigests } from './002-attachment-digests.js';
import { models } from './003-models.js';
import { context } from './004-context.js';
import { planHold } from './005-plan-hold.js';
import { outsideText } from './006-outside-text.js';
import { trust } from './007-trust.js';
import { repositories } from './008-repositories.js';
import { links } from './009-links.js';
import { nothingOfOldBoards } from './010-nothing-of-old-boards.js';
import type { Migration } from './migration.js';

/** Every migration of the board, in the order it is applied when the server starts. */
export const MIGRATIONS: readonly Migration[] = [
  workAndItsSession,
  attachmentDigests,
  models,
  context,
  planHold,
  outsideText,
  trust,
  repositories,
  links,
  nothingOfOldBoards,
];
