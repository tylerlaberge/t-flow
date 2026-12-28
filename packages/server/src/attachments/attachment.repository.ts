import type { Attachment } from '@t-flow/contract';
import { z } from 'zod';
import type { Database } from '../store/database.js';

/** An attachment as it is kept: what the API shows of it, less the address made from its id. */
export interface StoredAttachment extends Omit<Attachment, 'url'> {
  work: string;
  /** The digest of its bytes. `null`: it was kept before digests were. */
  digest: string | null;
}

const AttachmentRow = z
  .object({
    id: z.string(),
    work_id: z.string(),
    name: z.string(),
    media_type: z.string(),
    size: z.number(),
    added_by: z.enum(['you', 'agent']),
    stage: z.string().nullable(),
    cycle: z.number(),
    caption: z.string().nullable(),
    digest: z.string().nullable(),
  })
  .transform(
    (row): StoredAttachment => ({
      id: row.id,
      work: row.work_id,
      name: row.name,
      mediaType: row.media_type,
      size: row.size,
      by: row.added_by,
      stage: row.stage,
      cycle: row.cycle,
      caption: row.caption,
      digest: row.digest,
    }),
  );

const COLUMNS = 'id, work_id, name, media_type, size, added_by, stage, cycle, caption, digest';

/** The attachments of every piece of work, oldest first. */
export class AttachmentRepository {
  constructor(private readonly database: Database) {}

  insert(attachment: StoredAttachment): void {
    this.database.run(
      `INSERT INTO attachments (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      attachment.id,
      attachment.work,
      attachment.name,
      attachment.mediaType,
      attachment.size,
      attachment.by,
      attachment.stage,
      attachment.cycle,
      attachment.caption,
      attachment.digest,
    );
  }

  find(id: string): StoredAttachment | undefined {
    const row = this.database.first(`SELECT ${COLUMNS} FROM attachments WHERE id = ?`, id);
    return row && AttachmentRow.parse(row);
  }

  ofWork(work: string): StoredAttachment[] {
    return this.database
      .all(`SELECT ${COLUMNS} FROM attachments WHERE work_id = ? ORDER BY seq`, work)
      .map((row) => AttachmentRow.parse(row));
  }

  /** The file with these bytes that the same hand attached under this name at this step, if any. */
  findSame(
    file: Omit<StoredAttachment, 'id' | 'caption' | 'mediaType' | 'size'>,
  ): StoredAttachment | undefined {
    const row = this.database.first(
      `SELECT ${COLUMNS} FROM attachments
        WHERE work_id = ? AND name = ? AND added_by = ? AND stage IS ? AND cycle = ? AND digest = ?
        ORDER BY seq LIMIT 1`,
      file.work,
      file.name,
      file.by,
      file.stage,
      file.cycle,
      file.digest,
    );
    return row && AttachmentRow.parse(row);
  }

  /** How many each piece of work has, of those that have any. */
  countByWork(): Map<string, number> {
    const rows = this.database.all(
      'SELECT work_id, COUNT(*) AS count FROM attachments GROUP BY work_id',
    );
    const counted = z.array(z.object({ work_id: z.string(), count: z.number() })).parse(rows);
    return new Map(counted.map((row) => [row.work_id, row.count]));
  }

  countOfWork(work: string): number {
    const row = this.database.first(
      'SELECT COUNT(*) AS count FROM attachments WHERE work_id = ?',
      work,
    );
    return z.object({ count: z.number() }).parse(row).count;
  }
}
