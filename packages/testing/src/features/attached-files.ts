import type { Attachment } from '../api/types.js';

/** The files that a scenario attached to work, by their names, as T-Flow answered each time. */
export class AttachedFiles {
  private readonly files: Attachment[] = [];

  add(attachment: Attachment): void {
    this.files.push(attachment);
  }

  /** The file with this name that was attached last. */
  called(name: string): Attachment {
    const file = this.files.findLast((one) => one.name === name);
    if (!file) throw new Error(`No step before this one attaches a file "${name}".`);
    return file;
  }
}
