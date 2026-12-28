import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { KeyCookie } from '../access/key-cookie.js';
import { KeyFile } from '../access/key-file.js';
import { isAlive, type NotedServer, ServerFile } from '../server/server-file.js';
import { StateFolder } from '../server/state-folder.js';
import type { Repository } from '../workspace/repository.js';

const ProjectAnswer = z.object({ directory: z.string() });

/** How long it gets to answer. */
const ANSWER_WITHIN_MS = 2_000;

/**
 * The server of an earlier version of T-Flow, which ran one for each repository and noted it in the
 * git folder. One may run still when T-Flow is updated.
 */
export class EarlierServer {
  private readonly folder: StateFolder;

  constructor(private readonly repository: Pick<Repository, 'gitFolder' | 'isCheckedOutIn'>) {
    this.folder = new StateFolder(repository.gitFolder);
  }

  /** The one that runs for this repository now. `null`: none does. */
  async find(): Promise<NotedServer | null> {
    const noted = await new ServerFile(this.folder.serverFile).read();
    if (!noted || !isAlive(noted.pid)) return null;
    // A process id is used again in time, and a copy of the repository has a copy of the note. And one
    // that is too busy to answer has its board open all the same.
    return (await this.answersForThis(noted.url)) || this.boardIsOpen() ? noted : null;
  }

  private async answersForThis(url: string): Promise<boolean> {
    try {
      const key = await new KeyFile(this.folder.keyFile).read();
      const cookie = new KeyCookie(Number(new URL(url).port));
      const answer = await fetch(new URL('/api/project', url), {
        headers: key ? { cookie: cookie.showing(key) } : {},
        signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
      });
      const project = ProjectAnswer.safeParse(await answer.json());
      return project.success && (await this.repository.isCheckedOutIn(project.data.directory));
    } catch {
      return false;
    }
  }

  private boardIsOpen(): boolean {
    if (!existsSync(this.folder.database)) return false;
    const board = new DatabaseSync(this.folder.database);
    try {
      board.exec('PRAGMA locking_mode = EXCLUSIVE; BEGIN IMMEDIATE; ROLLBACK;');
      return false;
    } catch (error) {
      return error instanceof Error && /locked/.test(error.message);
    } finally {
      board.close();
    }
  }
}
