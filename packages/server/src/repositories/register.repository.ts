import { existsSync } from 'node:fs';
import { z } from 'zod';
import { Database } from '../store/database.js';
import { jsonColumn } from '../store/json-column.js';
import type { RepositoryPlace } from '../workspace/repository.js';

/** A repository T-Flow was opened in, as it is kept. */
export interface RepositoryRecord extends RepositoryPlace {
  /** By what the API and the app's address name it: its folder's name, or that and a number. */
  readonly id: string;
  /**
   * The digest of the file of the board it kept itself before, once that is part of this one.
   * `null`: it brought none.
   */
  readonly boardTaken: string | null;
}

const RepositoryRow = z
  .object({
    id: z.string(),
    name: z.string(),
    directory: z.string(),
    git_folder: z.string(),
    remote: z.string().nullable(),
    board_taken: z.string().nullable(),
  })
  .transform(
    (row): RepositoryRecord => ({
      id: row.id,
      name: row.name,
      root: row.directory,
      gitFolder: row.git_folder,
      remote: row.remote,
      boardTaken: row.board_taken,
    }),
  );

/** What has to be on the board of one that arrived: a digest of its rows, and its files. */
export interface BoardToCheck {
  rows: string;
  files: { id: string; name: string }[];
}

const CheckRow = z
  .object({
    id: z.string(),
    board_to_check: jsonColumn(
      z.object({
        rows: z.string(),
        files: z.array(z.object({ id: z.string(), name: z.string() })),
      }),
    ),
  })
  .transform((row) => ({ id: row.id, check: row.board_to_check satisfies BoardToCheck }));

const COLUMNS = 'id, name, directory, git_folder, remote, board_taken';

/**
 * Whether the board of a home folder has a repository at this place, asked by a command that is not
 * the server and before there is one.
 */
export function isRegistered(databaseFile: string, gitFolder: string): boolean {
  if (!existsSync(databaseFile)) return false;
  const board = new Database(databaseFile, { readOnly: true });
  try {
    if (!board.has('repositories')) return false;
    const found = 'SELECT id FROM repositories WHERE git_folder = ?';
    return board.first(found, gitFolder) !== undefined;
  } finally {
    board.close();
  }
}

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
      `INSERT INTO repositories (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?)`,
      record.id,
      record.name,
      record.root,
      record.gitFolder,
      record.remote,
      record.boardTaken,
    );
  }

  /** The boards that arrived and were not read back yet: a server was cut off before it had. */
  toCheck(): { id: string; check: BoardToCheck }[] {
    return this.database
      .all('SELECT id, board_to_check FROM repositories WHERE board_to_check IS NOT NULL')
      .map((row) => CheckRow.parse(row));
  }

  /** Notes what has to be here of the board of a repository. `null`: it was read back, and is here. */
  noteCheck(id: string, check: BoardToCheck | null): void {
    this.database.run(
      'UPDATE repositories SET board_to_check = ? WHERE id = ?',
      check && JSON.stringify(check),
      id,
    );
  }

  /** Forgets a repository, with all its work and with the trust in it, as if it had never come. */
  forget(id: string): void {
    this.database.transaction(() => {
      this.database.run('DELETE FROM work WHERE repository = ?', id);
      this.database.run('DELETE FROM trust WHERE repository = ?', id);
      this.database.run('DELETE FROM repositories WHERE id = ?', id);
    });
  }

  /** Keeps what a repository is called and where it is seen from, which may change. */
  update(record: RepositoryRecord): void {
    this.database.run(
      'UPDATE repositories SET name = ?, directory = ?, remote = ? WHERE id = ?',
      record.name,
      record.root,
      record.remote,
      record.id,
    );
  }
}
