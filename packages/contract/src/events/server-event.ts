import type { Flows } from '../flows/flow.js';
import type { Project } from '../project/project.js';
import type { Entry } from '../session/entry.js';
import type { QueuedMessage } from '../session/session.js';
import type { Work } from '../work/work.js';

/** A change to one session: a line written or rewritten, or its queue of unread messages. */
export type SessionChange =
  { work: string; entry: Entry } | { work: string; queued: QueuedMessage[] };

/**
 * One event of `GET /api/events`, the stream the app keeps open.
 * - `work`: a piece of work as it now stands, whole.
 * - `removed`: a piece of work was discarded.
 * - `session`: a line of a transcript, or a session's queue.
 * - `project`: the counts in the frame around every view.
 * - `flows`: the flows file was saved.
 */
export type ServerEvent = { id: string } & (
  | { type: 'work'; data: Work }
  | { type: 'removed'; data: { id: string } }
  | { type: 'session'; data: SessionChange }
  | { type: 'project'; data: Project }
  | { type: 'flows'; data: Flows }
);

export type ServerEventType = ServerEvent['type'];
