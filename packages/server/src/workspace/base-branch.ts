import type { Repository } from './repository.js';

/**
 * The branch new work starts from: the one checked out in the repository. The developer may
 * check another out while T-Flow runs, so it is read again whenever the project is asked for.
 */
export class BaseBranch {
  private name = 'HEAD';

  constructor(private readonly repository: Repository) {}

  /** The branch as it was last read. */
  get lastRead(): string {
    return this.name;
  }

  async read(): Promise<string> {
    this.name = await this.repository.checkedOut();
    return this.name;
  }
}
