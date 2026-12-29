import {
  access,
  chmod,
  constants,
  lstat,
  mkdir,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { CannotStart } from '../errors/cannot-start.js';
import { isThere, saysNothingIsThere } from '../system/what-is-there.js';
import { onDisk } from '../workspace/on-disk.js';
import type { Repository } from '../workspace/repository.js';

/** The permission bits of the owner. The rest are for everybody else on the machine. */
const OWNER_ALONE = 0o700;

/** The variable by which a developer keeps the folder somewhere else. */
const NAMED_BY = 'T_FLOW_HOME';

/** A file the developer edits, which T-Flow keeps in the folder. */
export type DevelopersFile = 'flows.yaml' | 'settings.yaml';

/**
 * The developer's own folder for T-Flow, `~/.t-flow`: their flows and their settings, and the one
 * board, for every repository they work in. No commit, clone or checkout can bring anything of it.
 * It holds whole transcripts, so it is for the developer alone. A `.t-flow` folder in a checkout has
 * the same name and is another thing, the `TFlowFolder`: that one comes with the repository.
 */
export class HomeFolder {
  private constructor(
    readonly path: string,
    /** The home of the developer, that the usual one is in. */
    readonly userHome: string,
  ) {}

  /** The folder as the environment names it, or else the usual one in the developer's home. */
  static of(
    environment: Readonly<Record<string, string | undefined>>,
    userHome: string,
  ): HomeFolder {
    const named = environment[NAMED_BY];
    if (!named) return new HomeFolder(join(userHome, '.t-flow'), userHome);
    if (isAbsolute(named)) return new HomeFolder(join(named), userHome);
    throw new CannotStart(
      [
        `${NAMED_BY} is ${named}, and has to be a whole path.`,
        '',
        'It names the folder of your board, flows and settings. A path that is not whole would name',
        'another folder in every directory you run t-flow in.',
      ].join('\n'),
    );
  }

  get flowsFile(): string {
    return join(this.path, 'flows.yaml');
  }

  get settingsFile(): string {
    return join(this.path, 'settings.yaml');
  }

  get database(): string {
    return join(this.path, 't-flow.db');
  }

  /** The attached files, each in a folder named for its id. */
  get files(): string {
    return join(this.path, 'files');
  }

  /**
   * The same files again, as links in a folder for each repository: that one alone is open to the
   * agents of the repository, who would otherwise read what was attached to work anywhere.
   */
  get filesForAgents(): string {
    return join(this.path, 'files-for-agents');
  }

  /** The key that every caller of the server's API shows. */
  get keyFile(): string {
    return join(this.path, 'key');
  }

  /** The note of the server that runs. */
  get serverFile(): string {
    return join(this.path, 'server.json');
  }

  /** What a server locks for as long as it lives. */
  get lockFile(): string {
    return join(this.path, 'server.lock');
  }

  /** The programs that stand in for heavy commands. */
  get heavy(): string {
    return join(this.path, 'heavy');
  }

  /** Where a board from before is put together, before all of it is taken in at once. */
  get arriving(): string {
    return join(this.path, 'arriving');
  }

  /** The folder as it is written for the developer: `~/.t-flow`, or its whole path outside their home. */
  get name(): string {
    const fromHome = relative(this.userHome, this.path);
    return this.isWithin(fromHome) ? join('~', fromHome) : this.path;
  }

  /** A path under the folder, as it is written for the developer: `~/.t-flow/flows.yaml`. */
  named(file: string): string {
    return join(this.name, file);
  }

  /**
   * Refuses to start where the folder is in a checkout of this repository. What is in a checkout may
   * come with a commit, and what is in this folder is taken for the developer's own word.
   */
  async refuseIn(repository: Pick<Repository, 'checkouts'>): Promise<void> {
    const home = await onDisk(this.path);
    for (const checkout of await repository.checkouts()) {
      const fromCheckout = relative(await onDisk(checkout), home);
      if (fromCheckout !== '' && !this.isWithin(fromCheckout)) continue;
      throw new CannotStart(
        [
          `T-Flow did not start: ${this.path} is in this repository.`,
          '',
          'T-Flow keeps your board, flows and settings in that folder, and a commit could bring what is',
          'in it.',
          `Set ${NAMED_BY} to the whole path of a folder outside of the repository.`,
        ].join('\n'),
      );
    }
  }

  /** Whether there is something of this name in the folder, though it be a link that leads nowhere. */
  async has(file: DevelopersFile): Promise<boolean> {
    return isThere(join(this.path, file));
  }

  /**
   * Makes the folder ready for a server, and closes it to everybody else, which closes all that is in
   * it. Another server may be at work in it at this moment.
   */
  async prepare(): Promise<void> {
    await this.orCannotUse(async () => {
      await mkdir(this.path, { recursive: true, mode: OWNER_ALONE });
      await this.close(this.path);
      await access(this.path, constants.R_OK | constants.W_OK | constants.X_OK);
    });
  }

  /** Closes everything in it as well. That is for the server that has it, since files come and go. */
  async closeAll(): Promise<void> {
    await this.orCannotUse(() => this.closeAllIn(this.path));
  }

  private async orCannotUse(work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      throw new CannotStart(
        [
          `T-Flow did not start: it cannot use ${this.path}.`,
          '',
          `T-Flow keeps your board, flows and settings in that folder: ${why}`,
          `Put that right, or set ${NAMED_BY} to the whole path of another folder.`,
        ].join('\n'),
      );
    }
  }

  /** Keeps a file in the folder, whole or not at all, for the developer alone. */
  async keep(file: DevelopersFile, bytes: Uint8Array): Promise<void> {
    const kept = join(this.path, file);
    const written = `${kept}.${process.pid}.new`;
    try {
      await writeFile(written, bytes, { flag: 'wx', mode: 0o600 });
      await rename(written, kept);
    } catch (error) {
      await rm(written, { force: true });
      throw error;
    }
  }

  /** The developer may be at work here, whose editor's files come and go. What went needs no closing. */
  private async closeAllIn(folder: string): Promise<void> {
    for (const entry of await unlessGone(readdir(folder, { withFileTypes: true }), [])) {
      // A link is the developer's to look after, with what it leads to.
      if (!entry.isDirectory() && !entry.isFile()) continue;
      const path = join(folder, entry.name);
      await unlessGone(this.close(path), undefined);
      if (entry.isDirectory()) await this.closeAllIn(path);
    }
  }

  /** Takes from everybody else what they may do with it. What the developer may do stays. */
  private async close(path: string): Promise<void> {
    await chmod(path, (await lstat(path)).mode & OWNER_ALONE);
  }

  /** True for a path that leads down from where it starts, and not to that place itself. */
  private isWithin(fromThere: string): boolean {
    return fromThere !== '' && !isAbsolute(fromThere) && fromThere.split(sep)[0] !== '..';
  }
}

async function unlessGone<Result>(asked: Promise<Result>, otherwise: Result): Promise<Result> {
  try {
    return await asked;
  } catch (error) {
    if (saysNothingIsThere(error)) return otherwise;
    throw error;
  }
}
