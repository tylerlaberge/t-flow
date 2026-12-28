import { join } from 'node:path';
import type { FlowsFile, TakenIn } from '../flows/flows-file.js';
import type { DevelopersFile, HomeFolder } from '../server/home-folder.js';
import { TFlowFolder } from '../server/t-flow-folder.js';
import { isThere, readAsItLies } from '../system/what-is-there.js';
import { inOneLine } from '../text/in-one-line.js';
import type { Repository } from '../workspace/repository.js';

/** Far more than any of the two files holds. What is larger is no file of a developer's. */
const MOST_BYTES = 1024 * 1024;

/** What became of the flows that come along, and the name of the repository they are from. */
interface Added {
  flows: readonly TakenIn[];
  from: string;
}

/** What becomes of a file that is found in a checkout. */
type Fate =
  /** It is copied to the home folder, which has none of this name. */
  | { kind: 'copied'; bytes: Uint8Array }
  /** Its flows are added to the ones there are, and this is what became of each. `null`: not added yet. */
  | { kind: 'added'; bytes: Uint8Array; flows: Added | null }
  /** Its flows should have been added, and either file is not valid. */
  | { kind: 'not-valid' }
  /** It stays where it is, and nothing reads it. */
  | { kind: 'left'; because: WhyLeft };

type WhyLeft =
  /** The developer has a file of their own in the home folder. */
  | 'has-own'
  /** They have none there, and this one is not taken for theirs. */
  | 'not-theirs'
  /** It is theirs, and they have no other. But the server runs already, and settings hold from its start. */
  | 'server-runs';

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
    const fateOf = async (file: DevelopersFile): Promise<Fate | null> => {
      const path = join(folder.path, file);
      if (!(await isThere(path))) return null;
      const bytes = wereTrusted ? await readAsItLies(path, MOST_BYTES) : null;
      const hasOwn = await home.has(file);
      if (bytes === null) return { kind: 'left', because: hasOwn ? 'has-own' : 'not-theirs' };
      if (file === 'flows.yaml') {
        return hasOwn ? { kind: 'added', bytes, flows: null } : { kind: 'copied', bytes };
      }
      if (hasOwn) return { kind: 'left', because: 'has-own' };
      return settingsToo ? { kind: 'copied', bytes } : { kind: 'left', because: 'server-runs' };
    };
    return new FilesFromBefore(home, await fateOf('flows.yaml'), await fateOf('settings.yaml'));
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
  addTo(
    flows: Pick<FlowsFile, 'takeIn'>,
    { name, folder }: Pick<Repository, 'name' | 'folder'>,
  ): void {
    if (this.flows?.kind !== 'added') return;
    const flowsOfIt = flows.takeIn(textOf(this.flows.bytes), { name, folder });
    this.flows =
      flowsOfIt === null
        ? { kind: 'not-valid' }
        : { ...this.flows, flows: { flows: flowsOfIt, from: name } };
  }

  /** What to tell the developer: which files were copied, which flows were added, and what is not read. */
  get lines(): string[] {
    const { flows, settings, home } = this;
    const copied = [
      ...(flows?.kind === 'copied' ? [named('flows.yaml')] : []),
      ...(settings?.kind === 'copied' ? [named('settings.yaml')] : []),
    ];
    const them = copied.length === 1 ? 'it' : 'them';
    const added = flows?.kind === 'added' && flows.flows ? this.linesOf(flows.flows) : [];
    return [
      ...(copied.length === 0
        ? []
        : [`Copied ${copied.join(' and ')} to ${home.name}: T-Flow reads ${them} there now.`]),
      ...added,
      ...(flows?.kind === 'not-valid'
        ? [
            `Did not add the flows of ${named('flows.yaml')} to ${home.named('flows.yaml')}, since one of the two is not valid. Copy them there by hand.`,
          ]
        : []),
      ...(flows?.kind === 'left' ? [this.notRead('flows.yaml', 'flows', flows.because)] : []),
      ...(flows?.kind === 'added' && added.length === 0
        ? [this.notRead('flows.yaml', 'flows', 'has-own')]
        : []),
      ...(settings?.kind === 'left'
        ? [this.notRead('settings.yaml', 'settings', settings.because)]
        : []),
    ];
  }

  /**
   * What was added, and for which repositories: those flows were for the one they came from alone. Then
   * what could not be added, and why.
   */
  private linesOf({ flows, from }: Added): string[] {
    const line = (forWhich: string, some: readonly TakenIn[]) =>
      some.length === 0
        ? []
        : [
            `Added the flows of ${named('flows.yaml')} to ${this.home.named('flows.yaml')}, for ${forWhich}: ${some.map(({ name }) => inOneLine(name)).join(', ')}.`,
          ];
    return [
      ...line(
        `${inOneLine(from)} alone`,
        flows.filter((flow) => 'isForItAlone' in flow && flow.isForItAlone),
      ),
      ...line(
        'the repositories they name',
        flows.filter((flow) => 'isForItAlone' in flow && !flow.isForItAlone),
      ),
      ...flows.flatMap((flow) =>
        'why' in flow
          ? [
              `Could not add "${inOneLine(flow.name)}" of ${named('flows.yaml')} to ${this.home.named('flows.yaml')}: ${inOneLine(flow.why)}. Copy it there by hand.`,
            ]
          : [],
      ),
    ];
  }

  private notRead(file: DevelopersFile, what: string, because: WhyLeft): string {
    const notRead = `T-Flow does not read ${named(file)}`;
    const own = this.home.named(file);
    switch (because) {
      case 'has-own':
        return `${notRead}: your ${what} are in ${own}`;
      case 'not-theirs':
        return `${notRead}: your ${what} go in ${own}, which is not there yet`;
      case 'server-runs':
        return `${notRead}, since it runs already, on the settings it was started with. To have these, copy the file to ${own}, then stop T-Flow and start it again.`;
      default:
        return because satisfies never;
    }
  }
}

const named = (file: string) => `${TFlowFolder.NAME}/${file}`;
const textOf = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
