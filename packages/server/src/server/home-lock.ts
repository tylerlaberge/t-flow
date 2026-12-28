import { closeSync, existsSync, openSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';

/** How long to wait for a lock that somebody only looks at, which takes them a moment. */
const LOOKED_AT_MS = 500;

const Busy = z.object({ errcode: z.literal(5) });

/**
 * That one server and no other serves a home folder. It is a lock the system holds for the process,
 * on a file of its own, so it ends with the process however that ends: a server that was killed
 * leaves nothing behind that could be taken for a server. What the lock is made of is an exclusive
 * transaction on an empty SQLite database, the one kind of file lock that Node has.
 */
export class HomeLock {
  private constructor(private readonly held: DatabaseSync) {}

  /** Takes the lock. `null`: a server has it. */
  static take(file: string): HomeLock | null {
    // Made first, so that it is for the developer alone from the start.
    closeSync(openSync(file, 'a', 0o600));
    const database = new DatabaseSync(file, { timeout: LOOKED_AT_MS });
    try {
      database.exec('BEGIN EXCLUSIVE');
      return new HomeLock(database);
    } catch (error) {
      database.close();
      if (Busy.safeParse(error).success) return null;
      throw error;
    }
  }

  /** Whether a server has it now. */
  static isTaken(file: string): boolean {
    if (!existsSync(file)) return false;
    const database = new DatabaseSync(file, { readOnly: true });
    try {
      database.prepare('SELECT name FROM sqlite_master').all();
      return false;
    } catch (error) {
      if (Busy.safeParse(error).success) return true;
      throw error;
    } finally {
      database.close();
    }
  }

  release(): void {
    this.held.close();
  }
}
