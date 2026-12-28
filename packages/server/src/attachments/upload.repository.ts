import { z } from 'zod';
import type { Database } from '../store/database.js';

/** A file sent ahead of the work or the message it will be attached to. */
export interface StoredUpload {
  id: string;
  name: string;
  mediaType: string;
  size: number;
  digest: string;
}

const UploadRow = z
  .object({
    id: z.string(),
    name: z.string(),
    media_type: z.string(),
    size: z.number(),
    digest: z.string(),
  })
  .transform(({ media_type, ...upload }): StoredUpload => ({ ...upload, mediaType: media_type }));

/** The uploads that nothing has claimed yet. */
export class UploadRepository {
  constructor(private readonly database: Database) {}

  insert(upload: StoredUpload): void {
    this.database.run(
      'INSERT INTO uploads (id, name, media_type, size, digest) VALUES (?, ?, ?, ?, ?)',
      upload.id,
      upload.name,
      upload.mediaType,
      upload.size,
      upload.digest,
    );
  }

  find(id: string): StoredUpload | undefined {
    const row = this.database.first(
      'SELECT id, name, media_type, size, digest FROM uploads WHERE id = ?',
      id,
    );
    return row && UploadRow.parse(row);
  }

  delete(id: string): void {
    this.database.run('DELETE FROM uploads WHERE id = ?', id);
  }
}
