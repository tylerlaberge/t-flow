import type { Readable } from 'node:stream';
import type { Attachment } from '@t-flow/contract';
import mime from 'mime';
import type { FileForAgent } from '../agents/agent-runtime.js';
import type { IdGenerator } from '../system/id-generator.js';
import type { Work } from '../work/work.js';
import type { WorktreeFile } from '../workspace/worktree-files.js';
import type { AttachmentRepository, StoredAttachment } from './attachment.repository.js';
import type { FileStore } from './file-store.js';

/** A file whose bytes T-Flow has taken in, ahead of the row that says what it is attached to. */
export interface StagedFile {
  id: string;
  name: string;
  mediaType: string;
  size: number;
  /** The digest of its bytes. */
  digest: string;
}

/** Who attached a file, and what they said of it. */
export interface Attribution {
  by: 'you' | 'agent';
  caption: string | null;
  /** True for a file that came with the work when it was added: it belongs to no stage. */
  cameWithTheWork?: boolean;
}

const UNKNOWN_KIND = 'application/octet-stream';

/**
 * The files of each piece of work: those the human adds, and those its agent attaches as proof.
 * A file is taken in first (staged), then kept as an attachment in the move that decides so.
 */
export class Attachments {
  constructor(
    private readonly files: FileStore,
    private readonly attachments: AttachmentRepository,
    private readonly ids: IdGenerator,
  ) {}

  /** Takes in the bytes a stream carries. */
  async stage(name: string, bytes: Readable): Promise<StagedFile> {
    const id = this.ids.next();
    const kept = await this.files.keep(id, name, bytes);
    return { id, name, mediaType: this.kindOf(name), ...kept };
  }

  /** Takes in a copy of a file of an agent's worktree, as it is now. */
  async stageCopy(file: WorktreeFile): Promise<StagedFile> {
    const id = this.ids.next();
    const kept = await this.files.keepCopy(id, file.name, file.path);
    return { id, name: file.name, mediaType: this.kindOf(file.name), ...kept };
  }

  /** Throws away staged files that were not kept after all. */
  async unstage(files: readonly StagedFile[]): Promise<void> {
    await Promise.all(files.map((file) => this.files.discard(file.id)));
  }

  /**
   * Keeps a staged file as an attachment of the work, at the stage the work is in now. A file
   * the agent attached at this step already, with the same name and the same bytes, is not kept
   * twice: an agent often attaches its proof and then names it again in its handoff.
   */
  keep(work: Work, file: StagedFile, attribution: Attribution): Attachment {
    const attachment: StoredAttachment = {
      ...file,
      work: work.id,
      by: attribution.by,
      caption: attribution.caption,
      stage: attribution.cameWithTheWork ? null : work.stageNow,
      cycle: work.record.cycle,
    };
    const there = attribution.by === 'agent' ? this.attachments.findSame(attachment) : undefined;
    if (there) return this.shown(there);
    this.attachments.insert(attachment);
    return this.shown(attachment);
  }

  find(id: string): StoredAttachment | undefined {
    return this.attachments.find(id);
  }

  ofWork(work: string): Attachment[] {
    return this.attachments.ofWork(work).map((attachment) => this.shown(attachment));
  }

  /** How many each piece of work has, of those that have any. */
  countByWork(): ReadonlyMap<string, number> {
    return this.attachments.countByWork();
  }

  countOfWork(work: string): number {
    return this.attachments.countOfWork(work);
  }

  /** The attachments with these ids, in the order given. */
  withIds(ids: readonly string[]): Attachment[] {
    return ids.flatMap((id) => {
      const attachment = this.attachments.find(id);
      return attachment ? [this.shown(attachment)] : [];
    });
  }

  /** Where an attachment is on disk, for an agent of its work's repository to read it. */
  forAgent(repository: string, { id, name }: Pick<Attachment, 'id' | 'name'>): FileForAgent {
    return { name, path: this.files.pathFor(repository, id, name) };
  }

  private shown({ work: _work, digest: _digest, ...attachment }: StoredAttachment): Attachment {
    return { ...attachment, url: `/api/attachments/${attachment.id}` };
  }

  private kindOf(name: string): string {
    return mime.getType(name) ?? UNKNOWN_KIND;
  }
}
