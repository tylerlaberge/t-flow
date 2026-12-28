import { z } from 'zod';
import type { Database } from '../store/database.js';

const TrustRow = z
  .object({ git_folder: z.string(), mark: z.string() })
  .transform((row): TrustedCopy => ({ gitFolder: row.git_folder, mark: row.mark }));

/**
 * The one copy of a repository that the human trusts: the one at this place that has this mark. Where
 * it was moved from this place, it is still to be trusted at the next, and known by its mark.
 */
export interface TrustedCopy {
  gitFolder: string;
  mark: string;
}

/** Which copy of each repository the human trusts, and since when. */
export class TrustRepository {
  constructor(private readonly database: Database) {}

  find(repository: string): TrustedCopy | null {
    const row = this.database.first(
      'SELECT git_folder, mark FROM trust WHERE repository = ?',
      repository,
    );
    return row === undefined ? null : TrustRow.parse(row);
  }

  /** Keeps this copy as the one that is trusted, in place of any other of the repository. */
  keep(repository: string, copy: TrustedCopy, givenAt: string): void {
    this.database.run(
      'INSERT OR REPLACE INTO trust (repository, git_folder, mark, given_at) VALUES (?, ?, ?, ?)',
      repository,
      copy.gitFolder,
      copy.mark,
      givenAt,
    );
  }
}
