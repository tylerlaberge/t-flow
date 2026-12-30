import { randomBytes } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CannotStart } from '../errors/cannot-start.js';
import { isLink, readAsItLies } from '../system/what-is-there.js';

const MARK_BYTES = 32;
/** Far more than a mark has. */
const MOST_BYTES = 64 * 1024;

/**
 * The folder `t-flow` in a repository's git folder, which every checkout of it shares. No commit,
 * clone or checkout can bring one. T-Flow leaves its mark there when the developer trusts the
 * repository: by it, it tells the copy they trusted from another one that came to its place.
 *
 * A folder that somebody packed up with its `.git` has whatever they put in this one too. So nothing
 * here is followed, since a link may lead to the same folder of another repository, and nothing but
 * the mark is read.
 */
export class StateFolder {
  readonly path: string;

  constructor(
    /** The git folder that every checkout of the repository shares. */
    gitFolder: string,
  ) {
    this.path = join(gitFolder, 't-flow');
  }

  private get markFile(): string {
    return join(this.path, 'mark');
  }

  /** Refuses where T-Flow would read or write through a link. */
  async refuseLinks(): Promise<void> {
    const places = [
      { name: '.git/t-flow', path: this.path },
      { name: '.git/t-flow/mark', path: this.markFile },
    ];
    for (const { name, path } of places) {
      if (!(await isLink(path))) continue;
      throw new CannotStart(
        [
          `T-Flow did not open this repository: ${name} is a symbolic link.`,
          '',
          'What T-Flow keeps in a git folder it makes there itself, and a link can lead it to any place on',
          `this machine. Remove it, and start T-Flow again: ${path}`,
        ].join('\n'),
      );
    }
  }

  /** The mark T-Flow left. `null`: there is none. Throws when it cannot be read. */
  async mark(): Promise<string | null> {
    if (await isLink(this.path)) return null;
    const bytes = await readAsItLies(this.markFile, MOST_BYTES);
    return bytes?.toString('utf8').trim() || null;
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
}
