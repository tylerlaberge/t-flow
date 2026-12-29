import { randomBytes } from 'node:crypto';
import { chmod, copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { Attachment, Handoff, History, Session, Work } from '../api/types.js';
import type { TempProject } from './temp-project.js';

const boards = fileURLToPath(new URL('../../fixtures/boards/', import.meta.url));

/** What the version that kept a board answered of it, piece of work by piece of work. */
export interface RecordedAnswers {
  work: Work[];
  sessions: Record<string, Session>;
  histories: Record<string, History>;
  handoffs: Record<string, Handoff[]>;
  attachments: Record<string, Attachment[]>;
}

/** How a board is left behind. */
export interface LeftBehind {
  /** The folder of the repository it is kept in: the git folder's, or the older one's. */
  in: '.git/t-flow' | '.t-flow/state';
  /** Whether the human trusted the repository, did not yet, or was never asked by so early a version. */
  trust: 'given' | 'not-given' | 'never-asked';
  /** Whether the server that kept it was stopped, or killed with its last writes still in the log. */
  server: 'stopped' | 'killed';
}

const AS_USUAL: LeftBehind = { in: '.git/t-flow', trust: 'given', server: 'stopped' };

/** The id of a process that no machine has. */
const NO_PROCESS = 999_999_999;

/**
 * A board as the versions of T-Flow before the home folder kept it: one for each repository, in the
 * repository. `fixtures/boards` holds two, recorded with the last of those versions: what was in the
 * database, the attached files, and what the API answered. So what a test takes up is what a
 * developer has, and no guess of the version that takes it up.
 */
export class RecordedBoard {
  private constructor(
    private readonly folder: string,
    private readonly sql: string,
    private readonly answersText: string,
  ) {}

  static async read(name: 'switchyard' | 'ledger'): Promise<RecordedBoard> {
    const folder = join(boards, name);
    const [sql, answers] = await Promise.all([
      readFile(join(folder, 'board.sql'), 'utf8'),
      readFile(join(folder, 'answers.json'), 'utf8'),
    ]);
    return new RecordedBoard(folder, sql, answers);
  }

  /**
   * Leaves the board behind in a repository: the database, the files, the key, and in git the
   * branch and the worktree of each piece of work.
   */
  async leaveIn(project: TempProject, how: Partial<LeftBehind> = {}): Promise<void> {
    const left = { ...AS_USUAL, ...how };
    const place = project.path(left.in);
    await mkdir(place, { recursive: true, mode: 0o700 });
    await this.keepDatabase(await this.filledIn(this.sql, project), place, left);
    await cp(join(this.folder, 'files'), join(place, 'files'), { recursive: true });
    await writeFile(join(place, 'key'), `${randomBytes(32).toString('base64url')}\n`, {
      mode: 0o600,
    });
    if (left.server === 'killed') {
      const note = { pid: NO_PROCESS, url: 'http://localhost:1', turnKey: 'x' };
      await writeFile(join(place, 'server.json'), JSON.stringify(note), { mode: 0o600 });
    }
    for (const { branch, worktree } of (await this.answersIn(project)).work) {
      if (worktree === null) await project.git('branch', branch);
      else await project.git('worktree', 'add', '--quiet', '-b', branch, worktree);
    }
  }

  /** What the version that kept it answered, had it kept it in this repository. */
  async answersIn(project: TempProject): Promise<RecordedAnswers> {
    return JSON.parse(await this.filledIn(this.answersText, project));
  }

  private async filledIn(text: string, project: TempProject): Promise<string> {
    return text
      .replaceAll('{{repository}}', project.directory)
      .replaceAll('{{worktrees}}', project.worktreesDirectory)
      .replaceAll('{{head}}', await project.git('rev-parse', 'HEAD'));
  }

  private async keepDatabase(sql: string, place: string, left: LeftBehind): Promise<void> {
    const made = join(place, 'being-made.db');
    const database = new DatabaseSync(made);
    database.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0;');
    database.exec(`BEGIN;\n${sql}\nCOMMIT;`);
    if (left.trust === 'not-given') database.exec('DELETE FROM trust;');
    if (left.trust === 'never-asked') {
      database.exec("DROP TABLE trust; DELETE FROM migrations WHERE name = 'trust';");
    }
    if (left.server === 'stopped') database.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    // Copied while it is open, the last writes are in the log alone: so a crash leaves them.
    for (const part of left.server === 'stopped' ? [''] : ['', '-wal']) {
      await copyFile(`${made}${part}`, join(place, `t-flow.db${part}`));
      await chmod(join(place, `t-flow.db${part}`), 0o600);
    }
    database.close();
    for (const part of ['', '-wal', '-shm']) await rm(`${made}${part}`, { force: true });
  }
}
