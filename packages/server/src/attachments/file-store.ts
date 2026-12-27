import { createReadStream, createWriteStream, type ReadStream } from 'node:fs';
import { copyFile, mkdir, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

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

  /** Keeps what a stream carries. Gives its size in bytes. */
  async keep(id: string, name: string, bytes: Readable): Promise<number> {
    await mkdir(join(this.directory, id), { recursive: true });
    await pipeline(bytes, createWriteStream(this.path(id, name)));
    return (await stat(this.path(id, name))).size;
  }

  /** Keeps a copy of a file as it is now. Gives its size in bytes. */
  async keepCopy(id: string, name: string, source: string): Promise<number> {
    await mkdir(join(this.directory, id), { recursive: true });
    await copyFile(source, this.path(id, name));
    return (await stat(this.path(id, name))).size;
  }

  /** The bytes of a kept file, or the part of them from `start` to `end`, both counted in. */
  read(id: string, name: string, range?: { start: number; end: number }): ReadStream {
    return createReadStream(this.path(id, name), range);
  }

  async discard(id: string): Promise<void> {
    await rm(join(this.directory, id), { recursive: true, force: true });
  }
}
