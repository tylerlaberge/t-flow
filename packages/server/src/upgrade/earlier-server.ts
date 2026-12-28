import { isAbsolute } from 'node:path';
import { z } from 'zod';
import { KeyCookie } from '../access/key-cookie.js';
import { KeyFile } from '../access/key-file.js';
import { ServerKey } from '../access/server-key.js';
import type { HomeFolder } from '../server/home-folder.js';
import { ProcessLook } from '../server/process-look.js';
import { isAlive, type NotedServer, readNote } from '../server/server-file.js';
import { StateFolder } from '../server/state-folder.js';
import type { Commands } from '../system/commands.js';
import { onDisk } from '../workspace/on-disk.js';
import type { Repository } from '../workspace/repository.js';

const ProjectAnswer = z.object({ directory: z.string().refine(isAbsolute) });

/** How long it gets to answer. */
const ANSWER_WITHIN_MS = 2_000;

/** A server of an earlier version that seems to run. */
export interface FoundEarlier extends NotedServer {
  /**
   * Whether the process that is noted is certain to be that server. A note is a file that anybody may
   * have written, and nobody is ended on its word.
   */
  isCertain: boolean;
}

/**
 * The server of an earlier version of T-Flow, which ran one for each repository and noted it in the
 * git folder. One may run still when T-Flow is updated. A repository that was packed up with its
 * `.git` may bring a note of any kind, so nothing in it is believed: only this machine is asked, no
 * key of the developer's own is shown, and which process it is, is found out.
 */
export class EarlierServer {
  private readonly folder: StateFolder;
  private readonly processes: ProcessLook;

  constructor(
    private readonly repository: Pick<Repository, 'gitFolder' | 'checkouts'>,
    private readonly home: HomeFolder,
    commands: Commands,
  ) {
    this.folder = new StateFolder(repository.gitFolder);
    this.processes = new ProcessLook(commands, home.path);
  }

  /** The one that runs for this repository now. `null`: none does. */
  async find(): Promise<FoundEarlier | null> {
    const noted = readNote(await this.folder.serverNote());
    if (!noted || !isAlive(noted.pid)) return null;
    // A process id is used again in time, and a copy of the repository has a copy of the note. One
    // that is too busy to answer has its board open all the same.
    if (await this.answersForThis(noted)) {
      const isCertain = await this.processes.listensOn(noted.pid, new URL(noted.url).port);
      return { ...noted, isCertain };
    }
    const hasItsBoard = await this.processes.hasOpen(noted.pid, this.folder.database);
    return hasItsBoard ? { ...noted, isCertain: true } : null;
  }

  private async answersForThis({ url }: NotedServer): Promise<boolean> {
    try {
      const key = await this.itsKey();
      const cookie = new KeyCookie(Number(new URL(url).port));
      const answer = await fetch(new URL('/api/project', url), {
        headers: key ? { cookie: cookie.showing(key) } : {},
        redirect: 'error',
        signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
      });
      const project = ProjectAnswer.safeParse(await answer.json());
      return project.success && (await this.isCheckout(project.data.directory));
    } catch {
      return false;
    }
  }

  /** The key of that server. `null`: it had none, or what lies there is the developer's own of today. */
  private async itsKey(): Promise<ServerKey | null> {
    const key = ServerKey.read((await this.folder.key()) ?? '');
    const own = await new KeyFile(this.home.keyFile).read();
    return key && own?.matches(key.text) ? null : key;
  }

  /** Whether this is one of the checkouts git knows. git is not sent to a place that a server names. */
  private async isCheckout(directory: string): Promise<boolean> {
    const [place, ...checkouts] = await Promise.all(
      [directory, ...(await this.repository.checkouts())].map(onDisk),
    );
    return checkouts.some((checkout) => checkout === place);
  }
}
