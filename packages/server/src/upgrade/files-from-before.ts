import { constants } from 'node:fs';
import { type FileHandle, lstat, open } from 'node:fs/promises';
import { join } from 'node:path';
import type { FlowsFile } from '../flows/flows-file.js';
import type { DevelopersFile, HomeFolder } from '../server/home-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';

/** Far more than any of the two files holds. What is larger is no file of a developer's. */
const MOST_BYTES = 1024 * 1024;

/**
 * The file itself and never what a link in its place leads to, and without waiting for one that
 * only looks like a file.
 */
const AS_IT_LIES = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK;

/** What becomes of a file that is found in a checkout. */
type Fate =
  /** It is copied to the home folder, which has none of this name. */
  | { kind: 'copied'; bytes: Uint8Array }
  /** Its flows are added to the ones there are, and these are their names. `null`: not added yet. */
  | { kind: 'added'; bytes: Uint8Array; flows: string[] | null }
  /** Its flows should have been added, and either file is not valid. */
  | { kind: 'not-valid' }
  /** It stays where it is, and nothing reads it. */
  | { kind: 'left' };

/**
 * The flows and the settings in the `.t-flow` folder of a checkout, where T-Flow read them before it
 * had the `HomeFolder`. Whoever wrote the repository may have written them, so T-Flow does not read
 * them. The one exception is a repository that the developer trusted when that still meant these
 * files too: there they are the developer's word already, and come along to the home folder, once.
 * What is there already stays: flows are added to it, and settings are not.
 */
export class FilesFromBefore {
  private isCopied = false;

  private constructor(
    private readonly home: HomeFolder,
    private flows: Fate | null,
    private readonly settings: Fate | null,
  ) {}

  /** Looks at what is there. Nothing is changed before `copy` and `addTo`. */
  static async find(
    folder: TFlowFolder,
    home: HomeFolder,
    /** Whether an earlier version had the developer's trust in this repository, at this place. */
    wereTrusted: boolean,
    /** Whether the settings may come along: not to a server that runs on others already. */
    settingsToo: boolean,
  ): Promise<FilesFromBefore> {
    const fateOf = async (file: DevelopersFile, mayCome: boolean, orElse: 'added' | 'left') => {
      const path = join(folder.path, file);
      if (!(await isThere(path))) return null;
      const bytes = mayCome ? await bytesOf(path) : null;
      if (bytes === null) return { kind: 'left' } as const;
      if (!(await home.has(file))) return { kind: 'copied', bytes } as const;
      return orElse === 'left'
        ? ({ kind: 'left' } as const)
        : ({ kind: 'added', bytes, flows: null } as const);
    };
    return new FilesFromBefore(
      home,
      await fateOf('flows.yaml', wereTrusted, 'added'),
      await fateOf('settings.yaml', wereTrusted && settingsToo, 'left'),
    );
  }

  /** What the settings say that come along, and so what holds from now on. `null`: none do. */
  get settingsText(): string | null {
    return this.settings?.kind === 'copied' ? textOf(this.settings.bytes) : null;
  }

  /** Copies what has no other in the home folder. The checkout keeps its files as they are. */
  async copy(): Promise<void> {
    if (this.isCopied) return;
    this.isCopied = true;
    if (this.flows?.kind === 'copied') await this.home.keep('flows.yaml', this.flows.bytes);
    if (this.settings?.kind === 'copied')
      await this.home.keep('settings.yaml', this.settings.bytes);
  }

  /** Adds the flows that come along to those that were there already. Doing so again adds none. */
  addTo(flows: Pick<FlowsFile, 'takeIn'>, repositoryFolder: string): void {
    if (this.flows?.kind !== 'added') return;
    const added = flows.takeIn(textOf(this.flows.bytes), repositoryFolder);
    this.flows = added === null ? { kind: 'not-valid' } : { ...this.flows, flows: added };
  }

  /** What to tell the developer: which files were copied, which flows were added, and what is not read. */
  get lines(): string[] {
    const { flows, settings, home } = this;
    const copied = [
      ...(flows?.kind === 'copied' ? [named('flows.yaml')] : []),
      ...(settings?.kind === 'copied' ? [named('settings.yaml')] : []),
    ];
    const them = copied.length === 1 ? 'it' : 'them';
    const added = flows?.kind === 'added' ? (flows.flows ?? []) : [];
    const isUnread = (fate: Fate | null) => fate?.kind === 'left';
    return [
      ...(copied.length === 0
        ? []
        : [`Copied ${copied.join(' and ')} to ${home.name}: T-Flow reads ${them} there now.`]),
      ...(added.length === 0
        ? []
        : [
            `Added the flows of ${named('flows.yaml')} to ${home.named('flows.yaml')}: ${added.join(', ')}.`,
          ]),
      ...(flows?.kind === 'not-valid'
        ? [
            `Did not add the flows of ${named('flows.yaml')} to ${home.named('flows.yaml')}, since one of the two is not valid. Copy them there by hand.`,
          ]
        : []),
      ...(isUnread(flows) || (flows?.kind === 'added' && added.length === 0)
        ? [this.notRead('flows.yaml', 'flows')]
        : []),
      ...(isUnread(settings) ? [this.notRead('settings.yaml', 'settings')] : []),
    ];
  }

  private notRead(file: DevelopersFile, what: string): string {
    return `T-Flow does not read ${named(file)}: your ${what} are in ${this.home.named(file)}`;
  }
}

const named = (file: string) => `${TFlowFolder.NAME}/${file}`;
const textOf = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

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
