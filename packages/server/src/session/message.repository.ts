import { z } from 'zod';
import type { Database } from '../store/database.js';
import { jsonColumn } from '../store/json-column.js';

/** A message of the human's to an agent: queued until the agent reads it, then delivered. */
export interface StoredMessage {
  id: string;
  work: string;
  text: string;
  /** The ids of the attachments it carries. */
  attachments: string[];
  state: 'queued' | 'delivered';
}

const MessageRow = z
  .object({
    id: z.string(),
    work_id: z.string(),
    text: z.string(),
    attachments: jsonColumn(z.array(z.string())),
    state: z.enum(['queued', 'delivered']),
  })
  .transform(({ work_id, ...message }): StoredMessage => ({ ...message, work: work_id }));

const COLUMNS = 'id, work_id, text, attachments, state';

/** Every message the human sent, in the order it was sent. */
export class MessageRepository {
  constructor(private readonly database: Database) {}

  insert(message: StoredMessage): void {
    this.database.run(
      `INSERT INTO messages (${COLUMNS}) VALUES (?, ?, ?, ?, ?)`,
      message.id,
      message.work,
      message.text,
      JSON.stringify(message.attachments),
      message.state,
    );
  }

  find(work: string, id: string): StoredMessage | undefined {
    const row = this.database.first(
      `SELECT ${COLUMNS} FROM messages WHERE work_id = ? AND id = ?`,
      work,
      id,
    );
    return row && MessageRow.parse(row);
  }

  /** The messages a work's agent has not read yet, oldest first. */
  queuedOf(work: string): StoredMessage[] {
    return this.database
      .all(
        `SELECT ${COLUMNS} FROM messages WHERE work_id = ? AND state = 'queued' ORDER BY seq`,
        work,
      )
      .map((row) => MessageRow.parse(row));
  }

  markDelivered(id: string): void {
    this.database.run("UPDATE messages SET state = 'delivered' WHERE id = ?", id);
  }

  delete(id: string): void {
    this.database.run('DELETE FROM messages WHERE id = ?', id);
  }
}
