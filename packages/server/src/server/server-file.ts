import { readFile, rm, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import { KeyCookie } from '../access/key-cookie.js';
import { KeyFile } from '../access/key-file.js';
import type { ServerKey } from '../access/server-key.js';
import type { Repository } from '../workspace/repository.js';
import { StateFolder } from './state-folder.js';

const RunningServer = z.object({ pid: z.number().int().positive(), url: z.url() });
const ProjectAnswer = z.object({
  directory: z.string(),
  checks: z.array(z.object({ ok: z.boolean(), text: z.string() })),
});

/** The server of a repository: its process, and the address it serves. */
type RunningServer = z.output<typeof RunningServer>;

/** What a server notes of itself. */
export interface ServerNote extends RunningServer {
  /** The key by which a heavy command asks for its turn. It is read from an agent's shell. */
  turnKey: string;
}

/** The server found running. */
export interface FoundServer extends RunningServer {
  /** The address that opens the app with its key. `null`: an earlier version runs, without one. */
  openAt: string | null;
  /** What it found wrong as it started, each with how to put it right. */
  failedChecks: string[];
}

/** How long a server that is said to run gets to answer for itself. */
const ANSWER_WITHIN_MS = 2_000;

/**
 * The note a server leaves in the state folder while it runs, so that the next `t-flow` command
 * finds it, in whichever checkout of the repository that is run. A server that was killed leaves
 * its note behind: the note alone proves nothing, so the server it names is asked.
 */
export class ServerFile {
  private readonly path: string;
  private readonly keyFile: KeyFile;

  constructor(
    /** The repository the note belongs to: only a server of this one counts. */
    private readonly repository: Pick<Repository, 'gitFolder' | 'isCheckedOutIn'>,
  ) {
    const state = new StateFolder(repository.gitFolder);
    this.path = state.serverFile;
    this.keyFile = new KeyFile(state.keyFile);
  }

  write(note: ServerNote): Promise<void> {
    return writeFile(this.path, `${JSON.stringify(note, null, 2)}\n`, { mode: 0o600 });
  }

  remove(): Promise<void> {
    return rm(this.path, { force: true });
  }

  /** The server that is running for this repository now, or `null`. */
  async running(): Promise<FoundServer | null> {
    const noted = await this.noted();
    if (!noted || !this.isAlive(noted.pid)) return null;
    const key = await this.keyFile.read();
    const project = await this.projectAt(noted.url, key);
    // A process id is used again in time, and a copy of the repository has a copy of the note: the
    // process must also be a T-Flow of this repository.
    if (!project || !(await this.repository.isCheckedOutIn(project.directory))) return null;
    return {
      ...noted,
      openAt: key?.addressOn(noted.url) ?? null,
      failedChecks: project.checks.filter((check) => !check.ok).map((check) => check.text),
    };
  }

  /** True while a process with this id exists. */
  isAlive(pid: number): boolean {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  }

  private async noted(): Promise<RunningServer | null> {
    try {
      const note = RunningServer.safeParse(JSON.parse(await readFile(this.path, 'utf8')));
      return note.success ? note.data : null;
    } catch {
      return null;
    }
  }

  /** The project as the server at this address tells it. `null`: none answers there. */
  private async projectAt(
    url: string,
    key: ServerKey | null,
  ): Promise<z.output<typeof ProjectAnswer> | null> {
    try {
      const cookie = new KeyCookie(Number(new URL(url).port));
      const answer = await fetch(new URL('/api/project', url), {
        headers: key ? { cookie: cookie.showing(key) } : {},
        signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
      });
      return ProjectAnswer.safeParse(await answer.json()).data ?? null;
    } catch {
      return null;
    }
  }
}
