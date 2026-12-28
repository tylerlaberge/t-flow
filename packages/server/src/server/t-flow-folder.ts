import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CannotStart } from '../errors/cannot-start.js';
import { isLink, readAsItLies } from '../system/what-is-there.js';

/**
 * What git is told to ignore: the worktrees T-Flow makes by default, and the state an earlier
 * version kept here, so that nobody commits what is left of it by accident.
 */
const IGNORED = 'state/\nworktrees/\n';
/** Far more than that file holds. */
const MOST_BYTES = 64 * 1024;

/**
 * The `.t-flow` folder of a checkout. By default it holds the agents' worktrees. It comes with the
 * repository, so somebody else may have filled it: T-Flow follows no link it would write through,
 * and keeps nothing of its own there. That is in the `StateFolder`, and what is the developer's in
 * the `HomeFolder`. Flows and settings that lie here are of an earlier version, or somebody's:
 * `FilesFromBefore` says what becomes of them.
 */
export class TFlowFolder {
  /** The folder's name, as the developer reads it in a path. */
  static readonly NAME = '.t-flow';

  readonly path: string;

  constructor(
    /** The top folder of the checkout. */
    readonly root: string,
  ) {
    this.path = join(root, TFlowFolder.NAME);
  }

  /** Where an earlier version read the settings. */
  get settingsFile(): string {
    return join(this.path, 'settings.yaml');
  }

  /** Where an earlier version kept its state, and where T-Flow reads none. */
  get formerState(): string {
    return join(this.path, 'state');
  }

  /** A path under the folder, as it is written for the developer: `.t-flow/worktrees`. */
  named(file: string): string {
    return `${TFlowFolder.NAME}/${file}`;
  }

  /**
   * Refuses to start where T-Flow would write through a link, out of the checkout, or take along a
   * flows file from somewhere else.
   */
  async refuseLinks(): Promise<void> {
    const written = [
      { name: TFlowFolder.NAME, path: this.path },
      ...['.gitignore', 'flows.yaml', 'worktrees'].map((file) => ({
        name: this.named(file),
        path: join(this.path, file),
      })),
    ];
    for (const { name, path } of written) {
      if (!(await isLink(path))) continue;
      throw new CannotStart(
        [
          `T-Flow did not start: ${name} is a symbolic link.`,
          '',
          `T-Flow uses ${TFlowFolder.NAME}, and a link can lead it to any place on this machine. A link`,
          `may come with the repository. Remove it, and start T-Flow again: ${path}`,
        ].join('\n'),
      );
    }
  }

  /** Makes the folder ready for a server, with the file that hides from git what git must not have. */
  async prepare(): Promise<void> {
    await mkdir(this.path, { recursive: true });
    const ignored = await readAsItLies(this.ignoreFile, MOST_BYTES);
    if (ignored?.toString('utf8') === IGNORED) return;
    // Put in the place of whatever is there: something that only looks like a file is never written to.
    const written = `${this.ignoreFile}.new`;
    await rm(written, { force: true });
    await writeFile(written, IGNORED, { flag: 'wx' });
    await rename(written, this.ignoreFile);
  }

  private get ignoreFile(): string {
    return join(this.path, '.gitignore');
  }
}
