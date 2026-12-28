import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CannotStart } from '../errors/cannot-start.js';

/**
 * What git is told to ignore: the worktrees T-Flow makes by default, and the state an earlier
 * version kept here, so that nobody commits what is left of it by accident.
 */
const IGNORED = 'state/\nworktrees/\n';

/**
 * The `.t-flow` folder of a checkout. It holds the developer's own files, the flows and the
 * settings, and by default the worktrees. It comes with the repository, so somebody else may have
 * filled it: T-Flow reads its files with care, follows no link it would write through, and keeps
 * nothing of its own there. That is in the `StateFolder`.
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

  get worktrees(): string {
    return this.path('worktrees');
  }

  /** Where an earlier version kept its state, and where T-Flow reads none. */
  get formerState(): string {
    return this.path('state');
  }

  /** A path under the folder, as it is written for the developer: `.t-flow/flows.yaml`. */
  named(file: string): string {
    return `${TFlowFolder.NAME}/${file}`;
  }

  /** Refuses to start where T-Flow would write through a link, out of the checkout. */
  async refuseLinks(): Promise<void> {
    const written = [
      { name: TFlowFolder.NAME, path: this.path() },
      ...['.gitignore', 'flows.yaml', 'worktrees'].map((file) => ({
        name: this.named(file),
        path: this.path(file),
      })),
    ];
    for (const { name, path } of written) {
      if (!(await this.isLink(path))) continue;
      throw new CannotStart(
        [
          `T-Flow did not start: ${name} is a symbolic link.`,
          '',
          'T-Flow writes there, and a link can lead what it writes to any place on this machine. A',
          `link may come with the repository. Remove it, and start T-Flow again: ${path}`,
        ].join('\n'),
      );
    }
  }

  /** Makes the folder ready for a server, with the file that hides from git what git must not have. */
  async prepare(): Promise<void> {
    await mkdir(this.path(), { recursive: true });
    if ((await this.ignored()) !== IGNORED) await writeFile(this.ignoreFile, IGNORED);
  }

  private get ignoreFile(): string {
    return this.path('.gitignore');
  }

  private async ignored(): Promise<string | null> {
    try {
      return await readFile(this.ignoreFile, 'utf8');
    } catch {
      return null;
    }
  }

  private async isLink(path: string): Promise<boolean> {
    try {
      return (await lstat(path)).isSymbolicLink();
    } catch {
      return false;
    }
  }

  private path(...segments: string[]): string {
    return join(this.repositoryRoot, TFlowFolder.NAME, ...segments);
  }
}
