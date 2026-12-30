import { join } from 'node:path';
import type { DevelopersFile, HomeFolder } from '../server/home-folder.js';
import type { TFlowFolder } from '../server/t-flow-folder.js';
import { isThere } from '../system/what-is-there.js';

/**
 * The flows and the settings that lie in the `.t-flow` folder of a checkout. Whoever wrote the
 * repository may have written them, so T-Flow does not read them: the developer's own are in the
 * `HomeFolder`. It only looks whether they are there, to say so to whoever expects them to hold.
 */
export class UnreadFiles {
  constructor(
    private readonly folder: TFlowFolder,
    private readonly home: HomeFolder,
  ) {}

  /** What to tell the developer, a line for each that is there. */
  async lines(): Promise<string[]> {
    return [
      ...(await this.lineOf('flows.yaml', 'flows')),
      ...(await this.lineOf('settings.yaml', 'settings')),
    ];
  }

  private async lineOf(file: DevelopersFile, what: string): Promise<string[]> {
    if (!(await isThere(join(this.folder.path, file)))) return [];
    const own = this.home.named(file);
    const where = (await this.home.has(file))
      ? `are in ${own}`
      : `go in ${own}, which is not there yet`;
    return [`T-Flow does not read ${this.folder.named(file)}: your ${what} ${where}`];
  }
}
