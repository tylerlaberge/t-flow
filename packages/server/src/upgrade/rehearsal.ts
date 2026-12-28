import { AttachmentRepository } from '../attachments/attachment.repository.js';
import { Attachments } from '../attachments/attachments.js';
import { FileStore } from '../attachments/file-store.js';
import { WorkRepository } from '../board/work.repository.js';
import { WorkViews } from '../board/work-views.js';
import { HandoffRepository } from '../handoffs/handoff.repository.js';
import { Handoffs } from '../handoffs/handoffs.js';
import { ModelChoice } from '../models/model-choice.js';
import { MessageRepository } from '../session/message.repository.js';
import type { Database } from '../store/database.js';
import { SystemClock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';

/**
 * Reads a board that arrives as the server reads its own, before it is taken in, and throws when it
 * cannot be read. One server shows the work of every repository and counts it together, so a row
 * that cannot be read would not only be missing: nobody would be shown anything any more.
 */
export function rehearse(arriving: Database, ids: IdGenerator): void {
  const works = new WorkRepository(arriving);
  const messages = new MessageRepository(arriving);
  // Nothing is written, so no file is ever looked for.
  const files = new FileStore('', '');
  const attachments = new Attachments(files, new AttachmentRepository(arriving), ids);
  const handoffs = new Handoffs(
    new HandoffRepository(arriving),
    attachments,
    ids,
    new SystemClock(),
  );
  const nothingHeavy = { of: () => [], count: null };
  const noHold = { find: () => null };
  // In a board that arrives the work is in no repository yet, which is one of no name.
  const everything = { ready: [''], notOnHold: [''] };
  const views = new WorkViews(
    works,
    handoffs,
    attachments,
    new ModelChoice(null),
    nothingHeavy,
    noHold,
    1,
    everything,
  );
  for (const { id } of views.all()) {
    handoffs.ofWork(id);
    attachments.ofWork(id);
    messages.queuedOf(id);
  }
}
