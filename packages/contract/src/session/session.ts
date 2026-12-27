import type { Attachment } from '../work/attachment.js';
import type { Entry } from './entry.js';

/** A message from the human that the agent has not read yet. */
export interface QueuedMessage {
  id: string;
  text: string;
  attachments: Attachment[];
}

export interface Session {
  entries: Entry[];
  queued: QueuedMessage[];
}

export interface SendMessage {
  text: string;
  /** Ids of files uploaded for it. */
  attachments?: string[];
}

/** Whether a message was read at once or waits for the agent. */
export interface MessageReceipt {
  id: string;
  state: 'delivered' | 'queued';
}
