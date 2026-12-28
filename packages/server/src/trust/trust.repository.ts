import type { Database } from '../store/database.js';

/** Where the human trusts the repository, by the place of its git folder, and since when. */
export class TrustRepository {
  constructor(private readonly database: Database) {}

  has(gitFolder: string): boolean {
    return (
      this.database.first('SELECT given_at FROM trust WHERE git_folder = ?', gitFolder) !==
      undefined
    );
  }

  keep(gitFolder: string, givenAt: string): void {
    this.database.run('INSERT INTO trust (git_folder, given_at) VALUES (?, ?)', gitFolder, givenAt);
  }
}
