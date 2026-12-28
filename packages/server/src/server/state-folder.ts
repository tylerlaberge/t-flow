import { chmod, lstat, mkdir, open, readdir } from 'node:fs/promises';
import { join } from 'node:path';

/** The permission bits of the owner. The rest are for everybody else on the machine. */
const OWNER_ALONE = 0o700;

/**
 * Everything the server keeps, in the repository's git folder: `.git/t-flow`. No commit can hold
 * that folder, so no clone and no checkout can bring state that T-Flow would act on. It holds
 * whole transcripts, so it is for the developer alone.
 */
export class StateFolder {
  readonly path: string;

  constructor(
    /** The git folder that every checkout of the repository shares. */
    gitFolder: string,
  ) {
    this.path = join(gitFolder, 't-flow');
  }

  get database(): string {
    return join(this.path, 't-flow.db');
  }

  get files(): string {
    return join(this.path, 'files');
  }

  get serverFile(): string {
    return join(this.path, 'server.json');
  }

  /** The key that every caller of the server's API shows. */
  get keyFile(): string {
    return join(this.path, 'key');
  }

  /** The programs that stand in for heavy commands. */
  get heavy(): string {
    return join(this.path, 'heavy');
  }

  /** True once T-Flow has kept anything for this repository. */
  async exists(): Promise<boolean> {
    try {
      await lstat(this.path);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Makes the folder ready for a server. What an earlier version kept was open to every user of
   * the machine, and is closed to them here. SQLite gives the files it adds beside the database
   * the mode the database has, so that one is made first.
   */
  async prepare(): Promise<void> {
    await mkdir(this.path, { recursive: true, mode: OWNER_ALONE });
    await chmod(this.path, OWNER_ALONE);
    await (await open(this.database, 'a', 0o600)).close();
    const kept = await readdir(this.path, { recursive: true, withFileTypes: true });
    for (const entry of kept) {
      if (!entry.isDirectory() && !entry.isFile()) continue;
      const path = join(entry.parentPath, entry.name);
      await chmod(path, (await lstat(path)).mode & OWNER_ALONE);
    }
  }
}
