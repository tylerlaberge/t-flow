import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, type ReadStream } from 'node:fs';
import { copyFile, mkdir, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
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
 * id, under its own name so that an agent reads it as the kind of file it is.
 */
export class FileStore {
  constructor(private readonly directory: string) {}

  /** Where a kept file is on disk. */
  path(id: string, name: string): string {
    return join(this.directory, id, basename(name) || 'file');
  }

  /** Keeps what a stream carries. */
  async keep(id: string, name: string, bytes: Readable): Promise<KeptBytes> {
    await mkdir(join(this.directory, id), { recursive: true });
    await pipeline(bytes, createWriteStream(this.path(id, name)));
    return this.kept(id, name);
  }

  /** Keeps a copy of a file as it is now. */
  async keepCopy(id: string, name: string, source: string): Promise<KeptBytes> {
    await mkdir(join(this.directory, id), { recursive: true });
    await copyFile(source, this.path(id, name));
    return this.kept(id, name);
  }

  /** The bytes of a kept file, or the part of them from `start` to `end`, both counted in. */
  read(id: string, name: string, range?: { start: number; end: number }): ReadStream {
    return createReadStream(this.path(id, name), range);
  }

  async discard(id: string): Promise<void> {
    await rm(join(this.directory, id), { recursive: true, force: true });
  }

  private async kept(id: string, name: string): Promise<KeptBytes> {
    const hash = createHash('sha256');
    await pipeline(this.read(id, name), hash);
    return { size: (await stat(this.path(id, name))).size, digest: hash.digest('hex') };
  }
}
