import { z } from 'zod';
import type { Database } from '../store/database.js';
import type { RepositoryPlace } from '../workspace/repository.js';

/** A repository T-Flow was opened in, as it is kept. */
export interface RepositoryRecord extends RepositoryPlace {
  /** By what the API and the app's address name it: its folder's name, or that and a number. */
  readonly id: string;
}

const RepositoryRow = z
  .object({
    id: z.string(),
    name: z.string(),
    directory: z.string(),
    git_folder: z.string(),
    remote: z.string().nullable(),
  })
  .transform(
    (row): RepositoryRecord => ({
      id: row.id,
      name: row.name,
      root: row.directory,
      gitFolder: row.git_folder,
      remote: row.remote,
    }),
  );

const WorktreeRow = z
  .object({ id: z.string(), worktree: z.string() })
  .transform((row): [string, string] => [row.id, row.worktree]);

const COLUMNS = 'id, name, directory, git_folder, remote';

/** Every repository T-Flow was opened in, in the order that was. */
export class RegisterRepository {
  constructor(private readonly database: Database) {}

  all(): RepositoryRecord[] {
    return this.database
      .all(`SELECT ${COLUMNS} FROM repositories ORDER BY seq`)
      .map((row) => RepositoryRow.parse(row));
  }

  insert(record: RepositoryRecord): void {
    this.database.run(
      `INSERT INTO repositories (${COLUMNS}) VALUES (?, ?, ?, ?, ?)`,
      record.id,
      record.name,
      record.root,
      record.gitFolder,
      record.remote,
    );
  }

  /** Keeps what a repository is called and where it is, all of which may change. */
  update(record: RepositoryRecord): void {
    this.database.run(
      'UPDATE repositories SET name = ?, directory = ?, git_folder = ?, remote = ? WHERE id = ?',
      record.name,
      record.root,
      record.gitFolder,
      record.remote,
      record.id,
    );
  }

  /** Where the work of a repository has its worktrees, by the id of the work. */
  worktreesOf(id: string): Map<string, string> {
    const found = 'SELECT id, worktree FROM work WHERE repository = ? AND worktree IS NOT NULL';
    return new Map(this.database.all(found, id).map((row) => WorktreeRow.parse(row)));
  }

  /**
   * Keeps that a repository is called something else at the place where it is, and so is the copy that is
   * trusted there. `before`: its git folder as it was called. `worktrees`: those that are too, by their work.
   */
  callAnew(
    record: RepositoryRecord,
    before: string,
    worktrees: Iterable<readonly [string, string]>,
  ): void {
    this.database.transaction(() => {
      this.update(record);
      this.database.run(
        'UPDATE trust SET git_folder = ? WHERE repository = ? AND git_folder = ?',
        record.gitFolder,
        record.id,
        before,
      );
      for (const [work, worktree] of worktrees) {
        this.database.run('UPDATE work SET worktree = ? WHERE id = ?', worktree, work);
      }
    });
  }

  /** Takes one off the board that has nothing there: no trust, and no work. */
  remove(id: string): void {
    this.database.run('DELETE FROM repositories WHERE id = ?', id);
  }

  /**
   * Keeps that a repository is what another was taken for, which was new and had nothing of its own.
   * `also`: what else is so from then on. All of it is kept, or none.
   */
  putInPlaceOf(newcomer: string, record: RepositoryRecord, also: () => void): void {
    this.database.transaction(() => {
      this.remove(newcomer);
      this.update(record);
      also();
    });
  }
}
