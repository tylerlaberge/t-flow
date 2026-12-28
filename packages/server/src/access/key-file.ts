import { readFile, writeFile } from 'node:fs/promises';
import { saysNothingIsThere } from '../system/what-is-there.js';
import { ServerKey } from './server-key.js';

/**
 * The file that keeps the server's key, for the developer alone. The key is made once, so that
 * a page that is open goes on working when the server is started again. Deleting the file makes a
 * new one at the next start, and shuts out every page that has the old one.
 */
export class KeyFile {
  constructor(private readonly path: string) {}

  /** The key. `null` where T-Flow never made one. An error is no such thing: it would make another. */
  async read(): Promise<ServerKey | null> {
    try {
      return ServerKey.read((await readFile(this.path, 'utf8')).trim());
    } catch (error) {
      if (saysNothingIsThere(error)) return null;
      throw error;
    }
  }

  async readOrMake(): Promise<ServerKey> {
    const kept = await this.read();
    if (kept) return kept;
    const key = ServerKey.random();
    await writeFile(this.path, `${key.text}\n`, { mode: 0o600 });
    return key;
  }
}
