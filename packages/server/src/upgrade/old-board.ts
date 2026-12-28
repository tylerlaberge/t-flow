import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { pipeline } from 'node:stream/promises';
import type { StateFolder } from '../server/state-folder.js';

/** Why the board of an earlier version is not to be had. */
export class CannotTakeBoard extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CannotTakeBoard';
  }
}

/**
 * The board that a repository kept itself, in its git folder, held so that nobody else can open it.
 * An earlier T-Flow that still runs has it open for as long as it lives, whether or not it finds the
 * time to answer: then it is not to be had. While it is held no such T-Flow can start on it.
 */
export class OldBoard {
  private constructor(
    private readonly held: DatabaseSync,
    readonly folder: StateFolder,
    /** The digest of its file, with everything in it: by it this very board is known again. */
    readonly digest: string,
  ) {}

  static async hold(folder: StateFolder): Promise<OldBoard> {
    const held = new DatabaseSync(folder.database, { timeout: 1_000 });
    try {
      held.exec('PRAGMA locking_mode = EXCLUSIVE; BEGIN IMMEDIATE; COMMIT;');
      // What a server that was killed left in the log comes into the file, which is then all there is.
      held.exec('PRAGMA fullfsync = ON; PRAGMA wal_checkpoint(TRUNCATE);');
      return new OldBoard(held, folder, await digestOf(folder.database));
    } catch (error) {
      held.close();
      const why = error instanceof Error ? error.message : String(error);
      throw new CannotTakeBoard(
        /locked/.test(why)
          ? 'an earlier version of T-Flow has it open'
          : `it cannot be opened: ${why}`,
      );
    }
  }

  /** Writes a copy of the database to a new file. The board itself stays as it is. */
  copyTo(file: string): void {
    this.held.prepare('VACUUM INTO ?').run(file);
  }

  /** Lets it go again, as it was. */
  release(): void {
    if (this.held.isOpen) this.held.close();
  }

  /** Deletes it, with all that went with it, and only then lets go of what was its file. */
  async delete(): Promise<void> {
    await this.folder.deleteBoard();
    this.release();
  }
}

async function digestOf(file: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}
