import type { Flow, KnownRepository, LinkPreview, RepositoryStanding } from '@t-flow/contract';
import { flowOf } from '../../fakes/flows';
import type { Answers } from '../../fakes/services';
import { openOver, settle } from '../../fakes/two-repositories';

const STANDINGS: readonly RepositoryStanding[] = ['ready', 'not-trusted', 'not-there'];

const issueOf = (repository: string) => `https://github.com/${repository}/issues/12`;

/** A flow as a scenario writes it. `for` is the folder of the one repository it is for, or `all`. */
export interface OfferedFlow {
  flow: string;
  takes: string;
  for: string;
  default: string;
}

type Opened = Awaited<ReturnType<typeof openOver>>;

/** An answer of the server's that is still to come. */
class LateAnswer {
  readonly promise: Promise<unknown>;
  come: (answer: unknown) => void = () => undefined;

  constructor() {
    this.promise = new Promise((resolve) => {
      this.come = resolve;
    });
  }
}

/**
 * The Add work form by itself, with no page, and with a server that answers from a table. It is given
 * issue #12 of a repository, as a link. A repository goes by its folder.
 */
export class FormByItself {
  /** Whether the server finds the repository of the issue on the board. */
  isFound = true;
  private repositories: KnownRepository[] = [];
  private flows: Flow[] | undefined;
  /** What the server answers besides what it says of the issue. */
  private readonly answers: Answers = {};
  private readonly late = new Map<string, { project: LateAnswer; models: LateAnswer }>();
  private readonly outOfReach = new Set<string>();
  private opened: Opened | null = null;

  hasRepository(folder: string, name: string, word: string): void {
    const standing = STANDINGS.find((one) => one === word);
    if (standing === undefined) throw new Error(`A repository is never "${word}".`);
    this.repositories.push({ id: folder, name, directory: `/code/${folder}`, standing });
  }

  offers(flows: OfferedFlow[]): void {
    this.flows = flows.map((sketch) => {
      const { flow: name, takes } = sketch;
      if (takes !== 'link' && takes !== 'description') throw new Error(`No flow takes "${takes}".`);
      return {
        ...flowOf(name, { Work: [['agent', 'Do the work']] }, 'Work'),
        input: takes,
        repositories: sketch.for === 'all' ? null : [sketch.for],
        default: sketch.default === 'yes',
      };
    });
  }

  /** The server cannot be asked what the issue is for work in this repository. */
  cannotAskAbout(folder: string): void {
    this.outOfReach.add(folder);
  }

  /** The server does not say what is so in this repository before `saysOf`. */
  waitsFor(folder: string): void {
    const late = { project: new LateAnswer(), models: new LateAnswer() };
    this.late.set(folder, late);
    this.answers[`/api/project?in=${folder}`] = late.project.promise;
    this.answers[`/api/models?in=${folder}`] = late.models.promise;
  }

  async saysOf(folder: string, baseBranch: string, model: string): Promise<void> {
    const late = this.late.get(folder);
    if (!late) throw new Error(`No step before this one has the server wait for "${folder}".`);
    late.project.come({ baseBranch });
    late.models.come({ default: model, models: [] });
    await settle();
  }

  /** Opens the form, with T-Flow opened in a repository or in none. */
  async open(folder: string | null): Promise<void> {
    const address = folder === null ? '/' : `/?in=${folder}`;
    this.opened = await openOver(address, this.repositories, this.answers, this.flows);
    this.form.open();
  }

  /** Writes the link of the issue into it, and lets the server answer. */
  async give(repository: string): Promise<void> {
    const { http } = this.app.services;
    for (const [path, answer] of this.answersAbout(repository)) http.nowAnswers(path, answer);
    this.form.writeLink(issueOf(repository));
    await settle();
  }

  /** A repository is there again, and the server finds the issue in it. */
  async comesBack(folder: string): Promise<void> {
    const back = this.repositories.find(({ id }) => id === folder);
    if (!back) throw new Error(`No repository is in "${folder}".`);
    this.isFound = true;
    const { http, events } = this.app.services;
    this.repositories = this.repositories.map((one) =>
      one === back ? { ...one, standing: 'ready' } : one,
    );
    for (const [path, answer] of this.answersAbout(back.name)) http.nowAnswers(path, answer);
    events.say({ id: '9', type: 'repositories', data: { repositories: this.repositories } });
    await settle();
  }

  /** The folders for which the server was asked what the issue is, in that order. */
  get askedFor(): (string | null)[] {
    return this.app.services.http.read
      .filter((path) => path.startsWith('/api/link'))
      .map((path) => new URL(path, 'http://t-flow.local').searchParams.get('in'));
  }

  get form(): Opened['stores']['addWork'] {
    return this.app.stores.addWork;
  }

  get defaultModel(): string | null {
    return this.app.stores.models.default;
  }

  private get app(): Opened {
    if (this.opened === null) throw new Error('No step before this one opens the form.');
    return this.opened;
  }

  /** What the server says of the issue, for work in each repository of the board and in none. */
  private answersAbout(repository: string): [path: string, answer: unknown][] {
    const known = this.repositories.filter(({ name }) => name === repository).map(({ id }) => id);
    const url = issueOf(repository);
    return [null, ...this.repositories.map(({ id }) => id)].map((folder) => {
      const preview: LinkPreview = {
        url,
        site: 'github',
        kind: 'ticket',
        name: '#12',
        branch: folder === null ? null : `tf/12-in-${folder}`,
        repository: { name: repository, known: this.isFound ? known : [] },
      };
      const path = `/api/link?url=${encodeURIComponent(url)}${folder === null ? '' : `&in=${folder}`}`;
      return [path, folder !== null && this.outOfReach.has(folder) ? unreachable() : preview];
    });
  }
}

/** What becomes of a request to a server that is not there. */
function unreachable(): Promise<never> {
  const refused = Promise.reject(new TypeError('Failed to fetch'));
  refused.catch(() => undefined);
  return refused;
}
