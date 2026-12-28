import type { Readable } from 'node:stream';
import type { Attachment, Upload } from '@t-flow/contract';
import type { WorkRepository } from '../board/work.repository.js';
import { Refusal } from '../errors/refusal.js';
import type { Moves } from '../moves/moves.js';
import type { StoredAttachment } from './attachment.repository.js';
import type { Attachments, StagedFile } from './attachments.js';
import type { Uploads } from './uploads.js';

/** A file as a request carries it. */
export interface IncomingFile {
  name: string;
  bytes: Readable;
  /** True once the bytes were read, if there were more of them than T-Flow takes. */
  wasCutShort(): boolean;
}

/** Where the human's files come in: attached to a piece of work, or sent ahead of one. */
export class AttachmentDesk {
  constructor(
    private readonly moves: Moves,
    private readonly works: WorkRepository,
    private readonly attachments: Attachments,
    private readonly uploads: Uploads,
  ) {}

  /** Takes in a file ahead of the work or the message it will go with. */
  async upload(incoming: IncomingFile): Promise<Upload> {
    const file = await this.taken(incoming);
    return this.uploads.keep(file);
  }

  /** Attaches a file to a piece of work as the human's, whatever state the work is in. */
  async attach(work: string, incoming: IncomingFile): Promise<Attachment> {
    this.mustExist(work);
    const file = await this.taken(incoming);
    try {
      return await this.moves.make((move) =>
        this.attachments.keep(move.work(work), file, { by: 'you', caption: null }),
      );
    } catch (error) {
      await this.attachments.unstage([file]);
      throw error;
    }
  }

  /** The attachments of a piece of work, oldest first. */
  ofWork(work: string): Attachment[] {
    this.mustExist(work);
    return this.attachments.ofWork(work);
  }

  /** An attachment, to serve its bytes. */
  find(id: string): StoredAttachment {
    const attachment = this.attachments.find(id);
    if (!attachment) throw new Refusal('not_found', `There is no attachment "${id}".`);
    return attachment;
  }

  /** The bytes of an incoming file, taken in whole. One that is too large is not kept at all. */
  private async taken(incoming: IncomingFile): Promise<StagedFile> {
    const file = await this.attachments.stage(incoming.name, incoming.bytes);
    if (!incoming.wasCutShort()) return file;
    await this.attachments.unstage([file]);
    throw new Refusal('invalid_input', `${incoming.name} is larger than T-Flow takes.`);
  }

  private mustExist(work: string): void {
    if (!this.works.find(work)) throw new Refusal('not_found', `There is no work "${work}".`);
  }
}
