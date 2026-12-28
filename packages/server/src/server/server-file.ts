import { readFile, rm, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import type { Repository } from '../workspace/repository.js';

const RunningServer = z.object({ pid: z.number().int().positive(), url: z.url() });
const ProjectAnswer = z.object({ directory: z.string() });

/** The server of a repository: its process, and the address it serves. */
export type RunningServer = z.output<typeof RunningServer>;

/** How long a server that is said to run gets to answer for itself. */
const ANSWER_WITHIN_MS = 2_000;

/**
 * The note a server leaves in the state folder while it runs, so that the next `t-flow` command
 * finds it, in whichever checkout of the repository that is run. A server that was killed leaves
 * its note behind: the note alone proves nothing, so the server it names is asked.
 */
export class ServerFile {
  constructor(
    private readonly path: string,
    /** The repository the note belongs to: only a server of this one counts. */
    private readonly repository: Pick<Repository, 'isCheckedOutIn'>,
  ) {}

  write(server: RunningServer): Promise<void> {
    return writeFile(this.path, `${JSON.stringify(server, null, 2)}\n`, { mode: 0o600 });
  }

  remove(): Promise<void> {
    return rm(this.path, { force: true });
  }

  /** The server that is running for this repository now, or `null`. */
  async running(): Promise<RunningServer | null> {
    const noted = await this.noted();
    if (!noted || !this.isAlive(noted.pid)) return null;
    return (await this.answersForThisRepository(noted.url)) ? noted : null;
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

  /**
   * A process id is used again in time, and a copy of the repository has a copy of the note: the
   * process must also be a T-Flow of this repository.
   */
  private async answersForThisRepository(url: string): Promise<boolean> {
    try {
      const answer = await fetch(new URL('/api/project', url), {
        signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
      });
      const project = ProjectAnswer.safeParse(await answer.json());
      return project.success && (await this.repository.isCheckedOutIn(project.data.directory));
    } catch {
      return false;
    }
  }
}
