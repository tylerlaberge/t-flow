import { workAndItsSession } from './001-work-and-its-session.js';
import type { Migration } from './migration.js';

/** Every migration, in the order it is applied when the server starts. */
export const MIGRATIONS: readonly Migration[] = [workAndItsSession];
