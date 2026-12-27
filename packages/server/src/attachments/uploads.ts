import type { Attachment, Upload } from '@t-flow/contract';
import { Refusal } from '../errors/refusal.js';
import type { Work } from '../work/work.js';
import type { Attachments, StagedFile } from './attachments.js';
import type { UploadRepository } from './upload.repository.js';

/**
 * Files the human sends ahead of the work or the message they go with. An upload waits until
 * it is claimed, and is then an attachment of the work that claimed it.
 */
export class Uploads {
  constructor(
    private readonly uploads: UploadRepository,
    private readonly attachments: Attachments,
  ) {}

  /** Keeps a file that was taken in, until work or a message claims it. */
  keep(file: StagedFile): Upload {
    this.uploads.insert(file);
    return { id: file.id, name: file.name, size: file.size };
  }

  /** Refuses unless every one of these is an upload still waiting to be claimed. */
  mustAllWait(ids: readonly string[]): void {
    for (const id of ids) {
      if (!this.uploads.find(id)) {
        throw new Refusal('unknown_upload', `No uploaded file "${id}" is waiting to be attached.`);
      }
    }
  }

  /** Makes these uploads attachments of the work, as the human's. */
  claim(work: Work, ids: readonly string[], cameWithTheWork: boolean): Attachment[] {
    this.mustAllWait(ids);
    return ids.flatMap((id) => {
      const upload = this.uploads.find(id);
      if (!upload) return [];
      this.uploads.delete(id);
      return [this.attachments.keep(work, upload, { by: 'you', caption: null, cameWithTheWork })];
    });
  }
}
