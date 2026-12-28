import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import type { FileHandle } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import type { StateFolder } from '../server/state-folder.js';
import { openAsItLies } from '../system/what-is-there.js';
import { CannotTakeBoard } from './cannot-take-board.js';

const READ_AT_ONCE = 1024 * 1024;

/**
 * The board that a repository kept itself, in its git folder, held so that nobody else can open it.
 * An earlier T-Flow that still runs has it open for as long as it lives, whether or not it finds the
 * time to answer: then it is not to be had. While it is held no such T-Flow can start on it.
 *
 * What holds it is a lock on the file, and the system forgets every lock that a process has on a file
 * as soon as that process closes the file once, by whichever way it had opened it. So nothing here
 * may open and close it by itself: it is read by the one `file` that was opened before the lock was
 * taken, and is closed after it was let go.
 */
export class OldBoard {
  private isLetGo = false;

  private constructor(
    private readonly held: DatabaseSync,
    private readonly file: FileHandle,
    readonly folder: StateFolder,
    /** The digest of its file, with everything in it: by it this very board is known again. */
    readonly digest: string,
  ) {}

  static async hold(folder: StateFolder): Promise<OldBoard> {
    await folder.refuseLinks();
    const file = await openAsItLies(folder.database);
    const held = new DatabaseSync(folder.database, { timeout: 1_000 });
    try {
      held.exec('PRAGMA locking_mode = EXCLUSIVE; BEGIN IMMEDIATE; COMMIT;');
      // What a server that was killed left in the log comes into the file, which is then all there is.
      // Nothing else is changed about it: whatever is begun here may be cut off half-way.
      held.exec('PRAGMA fullfsync = ON; PRAGMA wal_checkpoint(TRUNCATE);');
      return new OldBoard(held, file, folder, await digestOf(file));
    } catch (error) {
      held.close();
      await file.close();
      const why = error instanceof Error ? error.message : String(error);
      throw new CannotTakeBoard(
        /locked/.test(why)
          ? 'an earlier version of T-Flow has it open'
          : `it cannot be opened: ${why}`,
      );
    }
  }

  /** Whether the board there now is, byte for byte, the one with this digest. It is only read. */
  static async is(folder: StateFolder, digest: string): Promise<boolean> {
    await folder.refuseLinks();
    const file = await openAsItLies(folder.database);
    try {
      return (await digestOf(file)) === digest;
    } finally {
      await file.close();
    }
  }

  /** Writes a copy of the database to a new file. The board itself stays as it is. */
  copyTo(file: string): void {
    this.held.prepare('VACUUM INTO ?').run(file);
  }

  /** Lets it go again, with all that is in it. SQLite deletes its log first, which is empty. */
  async release(): Promise<void> {
    if (this.isLetGo) return;
    this.isLetGo = true;
    this.held.close();
    await this.file.close();
  }

  /**
   * Deletes it, with all that went with it, and lets go of what was its file. That is done in the same
   * breath: SQLite deletes the log by its name, and a moment later that may be the log of another.
   */
  async delete(): Promise<void> {
    try {
      await this.folder.deleteAllButTheBoard();
      rmSync(this.folder.database, { force: true });
    } finally {
      await this.release();
    }
  }
}

async function digestOf(file: FileHandle): Promise<string> {
  const hash = createHash('sha256');
  const chunk = Buffer.alloc(READ_AT_ONCE);
  for (let at = 0; ; ) {
    const { bytesRead } = await file.read(chunk, 0, chunk.length, at);
    if (bytesRead === 0) return hash.digest('hex');
    hash.update(chunk.subarray(0, bytesRead));
    at += bytesRead;
  }
}
