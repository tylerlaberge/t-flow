import { AttachmentRepository } from '../attachments/attachment.repository.js';
import { Attachments } from '../attachments/attachments.js';
import { FileStore } from '../attachments/file-store.js';
import { WorkRepository } from '../board/work.repository.js';
import { WorkViews } from '../board/work-views.js';
import { HandoffRepository } from '../handoffs/handoff.repository.js';
import { Handoffs } from '../handoffs/handoffs.js';
import { PlanHoldRepository } from '../limits/plan-hold.repository.js';
import { ModelChoice } from '../models/model-choice.js';
import { UsageRepository } from '../project/usage.repository.js';
import { MessageRepository } from '../session/message.repository.js';
import type { Database } from '../store/database.js';
import { SystemClock } from '../system/clock.js';
import { RandomIds } from '../system/id-generator.js';
import { CannotTakeBoard } from './cannot-take-board.js';

/** How long the list of all work may be, in characters: thousands of pieces of work are far less. */
const MOST_SHOWN = 64 * 1024 * 1024;

/**
 * Reads a board as the server does whenever it shows anything or makes a move, and throws when it
 * cannot be read. One server shows the work of every repository and counts it together, so a row that
 * cannot be read would not only be missing: nobody would be shown anything any more. So this is done
 * before a board that arrives is taken in, and once more with all of it in place, before that is saved.
 *
 * `arrived`: the repository whose rows are new. The work of a board that is still on its way is in
 * no repository, which is one of no name.
 */
export function rehearse(board: Database, arrived: string, repositories: string[]): void {
  const works = new WorkRepository(board);
  const messages = new MessageRepository(board);
  const ids = new RandomIds();
  // Nothing is written, so no file is ever looked for.
  const files = new FileStore('', '');
  const attachments = new Attachments(files, new AttachmentRepository(board), ids);
  const kept = new HandoffRepository(board);
  const handoffs = new Handoffs(kept, attachments, ids, new SystemClock());
  const views = new WorkViews(
    works,
    handoffs,
    attachments,
    new ModelChoice(null),
    { of: () => [], count: null },
    new PlanHoldRepository(board),
    1,
    { ready: repositories, notOnHold: repositories },
  );
  // The list of work is one text, sent whole to every page.
  if (JSON.stringify(views.all()).length > MOST_SHOWN) {
    throw new CannotTakeBoard('it holds more than T-Flow can show');
  }
  works.lastTicket();
  works.heldUp(repositories);
  works.unfinished(repositories);
  new UsageRepository(board).since('');
  for (const { id } of works.ofRepository(arrived)) {
    handoffs.ofWork(id);
    attachments.ofWork(id);
    messages.queuedOf(id);
  }
}
