import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { z } from 'zod';

/** A server: its process, and the address it serves. */
const NotedServer = z.object({ pid: z.number().int().positive(), url: z.url() });
export type NotedServer = z.output<typeof NotedServer>;

/** What a server notes of itself. */
export interface ServerNote extends NotedServer {
  /** The key by which a heavy command asks for its turn. It is read from an agent's shell. */
  turnKey: string;
}

/**
 * The note a server leaves while it runs, so that the next `t-flow` command and every heavy command
 * finds it. A server that was killed leaves its note behind, so the note alone proves nothing.
 */
export class ServerFile {
  constructor(private readonly path: string) {}

  /** Writes it in one move: somebody may be reading at any moment. */
  async write(note: ServerNote): Promise<void> {
    const written = `${this.path}.new`;
    await rm(written, { force: true });
    await writeFile(written, `${JSON.stringify(note, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    await rename(written, this.path);
  }

  remove(): Promise<void> {
    return rm(this.path, { force: true });
  }

  /** The server that is noted. `null`: none is, or the note cannot be read. */
  async read(): Promise<NotedServer | null> {
    try {
      const note = NotedServer.safeParse(JSON.parse(await readFile(this.path, 'utf8')));
      return note.success ? note.data : null;
    } catch {
      return null;
    }
  }
}

/** True while a process with this id exists. */
export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
