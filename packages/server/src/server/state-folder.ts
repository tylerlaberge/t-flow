import { randomBytes } from 'node:crypto';
import { lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const MARK_BYTES = 32;

/**
 * The folder `t-flow` in a repository's git folder, which every checkout of it shares. No commit,
 * clone or checkout can bring one. T-Flow leaves its mark there when the developer trusts the
 * repository: by it, it tells the copy they trusted from another one that came to its place. Before
 * there was one board, a repository's own was here, and it stays here until T-Flow is opened there.
 */
export class StateFolder {
  readonly path: string;

  constructor(
    /** The git folder that every checkout of the repository shares. */
    gitFolder: string,
  ) {
    this.path = join(gitFolder, 't-flow');
  }

  /** The board of an earlier version, which kept one in each repository. */
  get database(): string {
    return join(this.path, 't-flow.db');
  }

  get files(): string {
    return join(this.path, 'files');
  }

  get serverFile(): string {
    return join(this.path, 'server.json');
  }

  get keyFile(): string {
    return join(this.path, 'key');
  }

  private get heavy(): string {
    return join(this.path, 'heavy');
  }

  private get markFile(): string {
    return join(this.path, 'mark');
  }

  /** True where T-Flow has left or kept anything. */
  exists(): Promise<boolean> {
    return isThere(this.path);
  }

  /** Whether the board of an earlier version is here. */
  hasBoard(): Promise<boolean> {
    return isThere(this.database);
  }

  /** The mark T-Flow left. `null`: there is none that can be read. */
  async mark(): Promise<string | null> {
    try {
      return (await readFile(this.markFile, 'utf8')).trim() || null;
    } catch {
      return null;
    }
  }

  /** Leaves a new mark, which nobody can guess, in place of any there was. Gives it. */
  async leaveMark(): Promise<string> {
    const mark = randomBytes(MARK_BYTES).toString('base64url');
    await mkdir(this.path, { recursive: true, mode: 0o700 });
    const written = `${this.markFile}.new`;
    await rm(written, { force: true });
    await writeFile(written, `${mark}\n`, { flag: 'wx', mode: 0o600 });
    await rename(written, this.markFile);
    return mark;
  }

  /**
   * Deletes the board of an earlier version, once all of it is somewhere else, with everything that
   * went with it. The database goes last: as long as it is there, T-Flow knows that this is not done.
   */
  async deleteBoard(): Promise<void> {
    for (const path of [this.files, this.heavy, this.keyFile, this.serverFile]) {
      await rm(path, { recursive: true, force: true });
    }
    for (const part of ['-shm', '-wal', '']) await rm(`${this.database}${part}`, { force: true });
  }
}

async function isThere(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}
