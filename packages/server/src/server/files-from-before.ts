import { constants } from 'node:fs';
import { type FileHandle, lstat, open } from 'node:fs/promises';
import { join } from 'node:path';
import type { DevelopersFile, HomeFolder } from './home-folder.js';
import { TFlowFolder } from './t-flow-folder.js';

const FILES: readonly { file: DevelopersFile; what: string }[] = [
  { file: 'flows.yaml', what: 'flows' },
  { file: 'settings.yaml', what: 'settings' },
];

/** Far more than any of the two holds. What is larger is no file of a developer's. */
const MOST_BYTES = 1024 * 1024;

/**
 * The file itself and never what a link in its place leads to, and without waiting for one that
 * only looks like a file.
 */
const AS_IT_LIES = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

/** One of the two files, found in a checkout. */
interface Found {
  file: DevelopersFile;
  what: string;
  /** What it holds, if it is to come along. `null`: it stays where it is, and is not read. */
  bytes: Uint8Array | null;
}

/**
 * The flows and the settings in the `.t-flow` folder of a checkout, where T-Flow read them before it
 * had the `HomeFolder`. Whoever wrote the repository may have written them, so T-Flow does not read
 * them. The one exception is a repository that the developer trusted when that still meant these
 * files too: there they are the developer's word already, and come along to the home folder, once,
 * where that has none of its own.
 */
export class FilesFromBefore {
  private constructor(
    private readonly home: HomeFolder,
    private readonly found: readonly Found[],
  ) {}

  /** Looks at what is there. Nothing is changed before `bring`. */
  static async find(
    folder: TFlowFolder,
    home: HomeFolder,
    /** Whether an earlier version had the developer's trust in this repository, at this place. */
    wereTrusted: boolean,
  ): Promise<FilesFromBefore> {
    const found: Found[] = [];
    for (const { file, what } of FILES) {
      const path = join(folder.path, file);
      if (!(await isThere(path))) continue;
      const comesAlong = wereTrusted && !(await home.has(file));
      found.push({ file, what, bytes: comesAlong ? await bytesOf(path) : null });
    }
    return new FilesFromBefore(home, found);
  }

  /** What a file says that is to come along, and so what holds from now on. `null`: it does not. */
  textOf(file: DevelopersFile): string | null {
    const brought = this.brought.find((one) => one.file === file);
    return brought ? new TextDecoder().decode(brought.bytes) : null;
  }

  /** Copies what comes along to the home folder. The checkout keeps its files as they are. */
  async bring(): Promise<void> {
    for (const { file, bytes } of this.brought) await this.home.keep(file, bytes);
  }

  /** What to tell the developer: which files were copied, and which are not read. */
  get lines(): string[] {
    const copied = this.brought.map(({ file }) => named(file));
    const unread = this.found.filter(({ bytes }) => bytes === null);
    const them = copied.length === 1 ? 'it' : 'them';
    return [
      ...(copied.length === 0
        ? []
        : [`Copied ${copied.join(' and ')} to ${this.home.name}: T-Flow reads ${them} there now.`]),
      ...unread.map(
        ({ file, what }) =>
          `T-Flow does not read ${named(file)}: your ${what} are in ${this.home.named(file)}`,
      ),
    ];
  }

  private get brought(): (Found & { bytes: Uint8Array })[] {
    return this.found.flatMap((one) => (one.bytes === null ? [] : [{ ...one, bytes: one.bytes }]));
  }
}

const named = (file: string) => `${TFlowFolder.NAME}/${file}`;

async function isThere(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}

/** What a file holds. `null`: it is a link, no file at all, too large, or cannot be opened. */
async function bytesOf(path: string): Promise<Uint8Array | null> {
  let file: FileHandle;
  try {
    file = await open(path, AS_IT_LIES);
  } catch {
    return null;
  }
  try {
    const found = await file.stat();
    return found.isFile() && found.size <= MOST_BYTES ? await file.readFile() : null;
  } finally {
    await file.close();
  }
}
