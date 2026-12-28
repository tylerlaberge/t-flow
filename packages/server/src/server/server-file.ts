import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { z } from 'zod';

/** The names of this machine itself, by which T-Flow is served and nothing beyond it is reached. */
const THIS_MACHINE = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Whether an address is one that a T-Flow may serve. Whoever is asked there is shown a key, so no
 * note may send that anywhere else.
 */
function isOfThisMachine(address: string): boolean {
  const { protocol, hostname, port, username, password } = new URL(address);
  const isPlain = protocol === 'http:' && port !== '' && username === '' && password === '';
  return isPlain && THIS_MACHINE.includes(hostname);
}

/** A server: its process, and the address it serves. Process 1 is the system itself. */
const NotedServer = z.object({
  pid: z
    .number()
    .int()
    .min(2)
    .max(2 ** 31),
  url: z.url().refine(isOfThisMachine, { abort: true }),
});
export type NotedServer = z.output<typeof NotedServer>;

/** The server that a note tells of. `null`: it is no such note, or none at all. */
export function readNote(written: string | null): NotedServer | null {
  try {
    return NotedServer.safeParse(JSON.parse(written ?? '')).data ?? null;
  } catch {
    return null;
  }
}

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
    return readNote(await readFile(this.path, 'utf8').catch(() => null));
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
