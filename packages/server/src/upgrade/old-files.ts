import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, open } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';

/** How files are read here: the file itself, and never what a link in its place leads to. */
const AS_IT_LIES = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

const NOT_THERE = ['ENOENT', 'ENOTDIR'];

/**
 * The attached files of a board that a repository kept itself. Each is copied, written to the disk
 * itself, and read back and held against the one it was copied from.
 */
export class OldFiles {
  constructor(
    /** The folder they were kept in. */
    private readonly from: string,
  ) {}

  /**
   * Copies one. False: there is none to copy, since it was lost before, or since a link or something
   * else is in its place that T-Flow never put there.
   */
  async copy(id: string, name: string, to: string): Promise<boolean> {
    const source = join(this.from, id, basename(name) || 'file');
    if (!(await this.isKept(source))) return false;
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    // On a disk that can, this takes no time and no room: the two share their bytes until one changes.
    await copyFile(source, to, constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE);
    const copied = await open(to, 'r+');
    try {
      await copied.chmod(0o600);
      await copied.sync();
    } finally {
      await copied.close();
    }
    if ((await digestOf(source)) !== (await digestOf(to))) {
      throw new Error(`The copy of ${source} is not the same as the file.`);
    }
    return true;
  }

  /** Whether it is a file, in folders of its own all the way: no link leads out of here. */
  private async isKept(file: string): Promise<boolean> {
    try {
      const [folder, own, found] = await Promise.all(
        [this.from, dirname(file), file].map((path) => lstat(path)),
      );
      return Boolean(folder?.isDirectory() && own?.isDirectory() && found?.isFile());
    } catch (error) {
      if (error instanceof Error && 'code' in error && NOT_THERE.includes(String(error.code))) {
        return false;
      }
      throw error;
    }
  }
}

async function digestOf(path: string): Promise<string> {
  const file = await open(path, AS_IT_LIES);
  const hash = createHash('sha256');
  await pipeline(file.createReadStream(), hash);
  return hash.digest('hex');
}
