import type { ServerError } from '../errors/server-error.js';
import type { Flows } from '../flows/flow.js';
import type { Project } from '../project/project.js';
import type { KnownRepository } from '../project/repository.js';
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
 * - `project`: the counts in the frame around every view. It is told as to a request that names no
 *   repository: with several on the board, the parts of a repository are `null`.
 * - `flows`: the flows file was saved.
 * - `repositories`: one was opened, was trusted, went away or came back. This is all of them.
 * - `server-error`: something went wrong in T-Flow. It is not called `error`, which is what a browser calls
 *   it when the stream itself breaks off.
 */
export type ServerEvent = { id: string } & (
  | { type: 'work'; data: Work }
  | { type: 'removed'; data: { id: string } }
  | { type: 'session'; data: SessionChange }
  | { type: 'project'; data: Project }
  | { type: 'flows'; data: Flows }
  | { type: 'repositories'; data: { repositories: KnownRepository[] } }
  | { type: 'server-error'; data: ServerError }
);

export type ServerEventType = ServerEvent['type'];
