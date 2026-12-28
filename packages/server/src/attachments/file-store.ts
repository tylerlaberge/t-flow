import { createHash } from 'node:crypto';
import {
  copyFileSync,
  createReadStream,
  createWriteStream,
  existsSync,
  linkSync,
  mkdirSync,
  type ReadStream,
} from 'node:fs';
import { chmod, copyFile, mkdir, rm, stat } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

/** What is known of a file's bytes once they are kept. */
export interface KeptBytes {
  size: number;
  /** The SHA-256 of the bytes: two files with the same digest are the same file. */
  digest: string;
}

/**
 * The bytes of every file T-Flow keeps: uploads and attachments, each in a folder named for its
 * id, under its own name so that an agent reads it as the kind of file it is. They are for the
 * developer alone, whoever could read a file where it came from.
 *
 * An agent may read the files of its own repository without asking, and no others. So those are there
 * a second time, in a folder of the repository's: as links to the same bytes, which take no room.
 */
export class FileStore {
  constructor(
    private readonly directory: string,
    /** The folder of the folders that agents may read, one for each repository. */
    private readonly forAgents: string,
  ) {}

  /** Where a kept file is on disk. */
  path(id: string, name: string): string {
    return join(this.directory, id, basename(name) || 'file');
  }

  /** The folder that the agents of a repository may read. */
  private folderFor(repository: string): string {
    return join(this.forAgents, repository);
  }

  /** The same folder, made if it is not there yet: Claude Code is started with it. */
  openFor(repository: string): string {
    const folder = this.folderFor(repository);
    mkdirSync(folder, { recursive: true, mode: 0o700 });
    return folder;
  }

  /** Where an agent of a repository finds a kept file. It is put there now, if it is not yet. */
  pathFor(repository: string, id: string, name: string): string {
    const kept = this.path(id, name);
    const path = join(this.folderFor(repository), id, basename(kept));
    if (existsSync(path) || !existsSync(kept)) return path;
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    try {
      linkSync(kept, path);
    } catch {
      // A disk without links has a copy in place of one.
      copyFileSync(kept, path);
    }
    return path;
  }

  /** Keeps what a stream carries. */
  async keep(id: string, name: string, bytes: Readable): Promise<KeptBytes> {
    await this.makeFolder(id);
    await pipeline(bytes, createWriteStream(this.path(id, name), { mode: 0o600 }));
    return this.kept(id, name);
  }

  /** Keeps a copy of a file as it is now. */
  async keepCopy(id: string, name: string, source: string): Promise<KeptBytes> {
    await this.makeFolder(id);
    await copyFile(source, this.path(id, name));
    // A copy has the mode of the file it was made from.
    await chmod(this.path(id, name), 0o600);
    return this.kept(id, name);
  }

  /** The bytes of a kept file, or the part of them from `start` to `end`, both counted in. */
  read(id: string, name: string, range?: { start: number; end: number }): ReadStream {
    return createReadStream(this.path(id, name), range);
  }

  /** Throws a file away, and what the agents of its repository had of it. `null`: it was in none. */
  async discard(id: string, repository: string | null = null): Promise<void> {
    await rm(join(this.directory, id), { recursive: true, force: true });
    if (repository === null) return;
    await rm(join(this.folderFor(repository), id), { recursive: true, force: true });
  }

  private async makeFolder(id: string): Promise<void> {
    await mkdir(join(this.directory, id), { recursive: true, mode: 0o700 });
  }

  private async kept(id: string, name: string): Promise<KeptBytes> {
    const hash = createHash('sha256');
    await pipeline(this.read(id, name), hash);
    return { size: (await stat(this.path(id, name))).size, digest: hash.digest('hex') };
  }
}
