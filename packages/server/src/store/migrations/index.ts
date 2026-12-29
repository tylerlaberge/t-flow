import { workAndItsSession } from './001-work-and-its-session.js';
import { attachmentDigests } from './002-attachment-digests.js';
import { models } from './003-models.js';
import { context } from './004-context.js';
import { planHold } from './005-plan-hold.js';
import { outsideText } from './006-outside-text.js';
import { trust } from './007-trust.js';
import { repositories } from './008-repositories.js';
import { links } from './009-links.js';
import type { Migration } from './migration.js';

/** The migrations of a board that a repository kept itself, in its git folder: all there will ever be. */
export const MIGRATIONS_OF_ONE_REPOSITORY: readonly Migration[] = [
  workAndItsSession,
  attachmentDigests,
  models,
  context,
  planHold,
  outsideText,
  trust,
];

/** Every migration of the one board, in the order it is applied when the server starts. */
export const MIGRATIONS: readonly Migration[] = [
  ...MIGRATIONS_OF_ONE_REPOSITORY,
  repositories,
  links,
];

/** What brings the rows of a board that a repository kept itself to what those of the one board are. */
export const MIGRATIONS_TO_MOVE: readonly Migration[] = [...MIGRATIONS_OF_ONE_REPOSITORY, links];
