import { randomBytes } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CannotStart } from '../errors/cannot-start.js';
import { isLink, isThere, readAsItLies } from '../system/what-is-there.js';

const MARK_BYTES = 32;
/** Far more than a mark, a key or the note of a server has. */
const MOST_BYTES = 64 * 1024;
const DATABASE = 't-flow.db';

/** Everything any version of T-Flow keeps or kept in the folder, by its name. */
const KEPT = [
  DATABASE,
  `${DATABASE}-wal`,
  `${DATABASE}-shm`,
  `${DATABASE}-journal`,
  'files',
  'heavy',
  'key',
  'server.json',
  'mark',
] as const;

/**
 * The folder `t-flow` in a repository's git folder, which every checkout of it shares. No commit,
 * clone or checkout can bring one. T-Flow leaves its mark there when the developer trusts the
 * repository: by it, it tells the copy they trusted from another one that came to its place. Before
 * there was one board, a repository's own was here, and it stays here until T-Flow is opened there.
 *
 * A folder that somebody packed up with its `.git` has whatever they put in this one too. So nothing
 * here is followed: a link may lead to the same folder of another repository.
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
    return join(this.path, DATABASE);
  }

  get files(): string {
    return join(this.path, 'files');
  }

  private get markFile(): string {
    return join(this.path, 'mark');
  }

  /** Refuses where T-Flow would read, write or delete through a link. */
  async refuseLinks(): Promise<void> {
    const places = [this.path, ...KEPT.map((name) => join(this.path, name))];
    for (const place of places) {
      if (!(await isLink(place))) continue;
      const name =
        place === this.path ? '.git/t-flow' : join('.git/t-flow', place.slice(this.path.length));
      throw new CannotStart(
        [
          `T-Flow did not open this repository: ${name} is a symbolic link.`,
          '',
          'What T-Flow keeps in a git folder it makes there itself, and a link can lead it to any place on',
          `this machine. Remove it, and start T-Flow again: ${place}`,
        ].join('\n'),
      );
    }
  }

  /** True where T-Flow has left or kept anything. */
  exists(): Promise<boolean> {
    return isThere(this.path);
  }

  /** Whether the board of an earlier version is here. */
  hasBoard(): Promise<boolean> {
    return isThere(this.database);
  }

  /** The mark T-Flow left. `null`: there is none. Throws when it cannot be read. */
  mark(): Promise<string | null> {
    return this.read('mark');
  }

  /** The key of an earlier version's server, as it was written down. */
  key(): Promise<string | null> {
    return this.read('key');
  }

  /** What an earlier version's server noted of itself. */
  serverNote(): Promise<string | null> {
    return this.read('server.json');
  }

  /** Leaves a new mark, which nobody can guess, in place of any there was. Gives it. */
  async leaveMark(): Promise<string> {
    await this.refuseLinks();
    const mark = randomBytes(MARK_BYTES).toString('base64url');
    await mkdir(this.path, { recursive: true, mode: 0o700 });
    const written = `${this.markFile}.new`;
    await rm(written, { force: true });
    await writeFile(written, `${mark}\n`, { flag: 'wx', mode: 0o600 });
    await rename(written, this.markFile);
    return mark;
  }

  /**
   * Deletes what went with the board of an earlier version, once all of it is somewhere else. The
   * database itself goes last: as long as it is there, T-Flow knows that this is not done.
   */
  async deleteAllButTheBoard(): Promise<void> {
    await this.refuseLinks();
    for (const path of KEPT.map((name) => join(this.path, name))) {
      if (path === this.markFile || path === this.database) continue;
      await rm(path, { recursive: true, force: true });
    }
  }

  /** Whether a change to the board was begun and not ended. No version of T-Flow leaves one so. */
  isHalfChanged(): Promise<boolean> {
    return isThere(`${this.database}-journal`);
  }

  /** A small file of it. `null`: there is none, or there is something else in its place. */
  private async read(name: (typeof KEPT)[number]): Promise<string | null> {
    if (await isLink(this.path)) return null;
    const bytes = await readAsItLies(join(this.path, name), MOST_BYTES);
    return bytes?.toString('utf8').trim() || null;
  }
}
