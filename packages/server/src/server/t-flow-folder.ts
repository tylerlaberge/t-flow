import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** What T-Flow keeps out of git: its state, and the worktrees it makes by default. */
const IGNORED = 'state/\nworktrees/\n';

/**
 * The `.t-flow` folder of a repository. The developer's own files are at its top: the flows and
 * the settings. Under `state` is everything the server keeps, which git never sees.
 */
export class TFlowFolder {
  /** The folder's name, as the developer reads it in a path. */
  static readonly NAME = '.t-flow';

  constructor(private readonly repositoryRoot: string) {}

  get flowsFile(): string {
    return this.path('flows.yaml');
  }

  get settingsFile(): string {
    return this.path('settings.yaml');
  }

  get database(): string {
    return this.path('state', 't-flow.db');
  }

  get files(): string {
    return this.path('state', 'files');
  }

  get serverFile(): string {
    return this.path('state', 'server.json');
  }

  /** The programs that stand in for heavy commands. */
  get heavy(): string {
    return this.path('state', 'heavy');
  }

  get worktrees(): string {
    return this.path('worktrees');
  }

  /** A path under the folder, as it is written for the developer: `.t-flow/flows.yaml`. */
  named(file: string): string {
    return `${TFlowFolder.NAME}/${file}`;
  }

  /** Makes the folder ready for a server: its state folder, and the file that hides it from git. */
  async prepare(): Promise<void> {
    await mkdir(this.path('state'), { recursive: true });
    await writeFile(this.path('.gitignore'), IGNORED);
  }

  private path(...segments: string[]): string {
    return join(this.repositoryRoot, TFlowFolder.NAME, ...segments);
  }
}
