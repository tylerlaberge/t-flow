import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MANIFEST = join('.claude-plugin', 'plugin.json');

/**
 * T-Flow as a Claude Code plugin: the folder that holds its skills and its agents, which every
 * agent T-Flow starts is given. It is the nearest folder above the server's own code with a
 * plugin manifest. There is none when T-Flow is installed without the rest of its repository.
 */
export class PluginRoot {
  constructor(
    /** Where to look from: the folder of the server's own code. */
    private readonly from: string,
  ) {}

  find(): string | null {
    for (let folder = this.from; ; folder = dirname(folder)) {
      if (existsSync(join(folder, MANIFEST))) return folder;
      if (dirname(folder) === folder) return null;
    }
  }
}
