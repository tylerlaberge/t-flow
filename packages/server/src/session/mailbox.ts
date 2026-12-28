import type { QueuedMessage } from '@t-flow/contract';
import type { Attachments } from '../attachments/attachments.js';
import type { News } from '../moves/news.js';
import type { Work } from '../work/work.js';
import type { MessageRepository, StoredMessage } from './message.repository.js';

/**
 * The human's messages on their way to an agent. A message is posted to the queue, and handed
 * over when the agent can read: at once between tool calls, later while a tool call runs, or
 * when queued, paused or failed work is set going again.
 */
export class Mailbox {
  constructor(
    private readonly messages: MessageRepository,
    private readonly attachments: Attachments,
  ) {}

  post(message: StoredMessage, news: News): void {
    this.messages.insert(message);
    news.queueChanged(message.work);
  }

  /** Hands the work's agent every message it can read now, oldest first. */
  deliver(work: Work, news: News): void {
    const queued = this.messages.queuedOf(work.id);
    if (queued.length > 0) work.hasMail();
    for (const message of queued) {
      if (!work.canRead) return;
      const attachments = this.attachments.withIds(message.attachments);
      const files = attachments.map((attachment) =>
        this.attachments.forAgent(work.record.repository, attachment),
      );
      work.read({ id: message.id, text: message.text, attachments, files });
      this.messages.markDelivered(message.id);
      news.queueChanged(work.id);
    }
  }

  /** The messages a work's agent has not read yet, as the API shows them. */
  queuedOf(work: string): QueuedMessage[] {
    return this.messages.queuedOf(work).map((message) => ({
      id: message.id,
      text: message.text,
      attachments: this.attachments.withIds(message.attachments),
    }));
  }
}
