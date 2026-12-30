import type { KnownAs, KnownRepository, RepositoryStanding } from '@t-flow/contract';
import { AppStores } from '../../../src/app/app-stores';
import { flowOf } from '../../fakes/flows';
import { type Answers, FakeServices } from '../../fakes/services';
import { workAt } from '../../fakes/works';
import { World } from '../../fakes/world';

/** How a repository stands, as a scenario says it. */
const STANDINGS = new Map<string, RepositoryStanding>([
  ['ready', 'ready'],
  ['not trusted', 'not-trusted'],
  ['not there', 'not-there'],
]);

export function standingCalled(words: string): RepositoryStanding {
  const standing = STANDINGS.get(words);
  if (standing === undefined) throw new Error(`A repository is never "${words}".`);
  return standing;
}

/** It goes by its folder, which is in `/code`. */
export function repositoryIn(folder: string, standing: RepositoryStanding): KnownRepository {
  return { id: folder, name: `quietloop/${folder}`, directory: `/code/${folder}`, standing };
}

/** What a repository brings that brings nothing. */
const NOTHING = {
  hooks: [],
  mcpServers: [],
  otherSettings: [],
  worktreesOutside: null,
  unreadable: [],
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The app in no browser, over the repositories of a scenario, with a server that answers from a table. */
export class AppByItself {
  private readonly there = new World();
  /** Which other one a repository may be, by its folder. */
  private readonly mayBe = new Map<string, KnownAs>();
  private readonly answers: Answers = {};
  private opened: { services: FakeServices; stores: AppStores } | null = null;

  constructor() {
    this.there.works.splice(0);
    this.there.repositories.splice(0);
  }

  // What is said before it opens

  hasRepository(repository: KnownRepository): void {
    this.there.repositories.push(repository);
  }

  /** An agent has the work, as far as the server knows. */
  hasWork(title: string, repository: string): void {
    this.there.works.push({ ...workAt({ title, at: 'Implement' }), repository });
  }

  /** These, and none of those that there usually are. */
  hasFlows(flows: { name: string; repositories: string[] | null; isDefault: boolean }[]): void {
    this.there.flows.flows = flows.map(({ name, repositories, isDefault }) => ({
      ...flowOf(name, { Work: [['agent', 'Do the work']] }, 'Work'),
      repositories,
      default: isDefault,
    }));
  }

  isMaybe(copy: string, other: string, unfinished: number): void {
    const { standing: _, ...known } = this.find(other);
    this.mayBe.set(copy, { ...known, unfinished });
  }

  // What happens to it

  async open(address: string): Promise<void> {
    const services = new FakeServices(this.all, address);
    this.opened = { services, stores: new AppStores(services) };
    this.stores.mount();
    await settle();
  }

  /** The tab is the same, with its address and what it remembers. */
  async load(): Promise<void> {
    const { services, stores } = this.app;
    stores.dispose();
    this.opened = { services, stores: new AppStores(services) };
    this.stores.mount();
    await settle();
  }

  /** The server tells every app which repositories are on the board now, and how each stands. */
  async boardIs(repositories: KnownRepository[]): Promise<void> {
    this.there.repositories.splice(0, this.there.repositories.length, ...repositories);
    this.answerAnew();
    const data = { repositories: [...repositories] };
    this.services.events.say({ id: '9', type: 'repositories', data });
    await settle();
  }

  /** One of them stands otherwise now, and the others as they did. One that was not there is the last. */
  async standsNow(folder: string, standing: RepositoryStanding): Promise<void> {
    const { repositories } = this.there;
    const isThere = repositories.some(({ id }) => id === folder);
    const now = isThere ? repositories : [...repositories, repositoryIn(folder, standing)];
    await this.boardIs(now.map((one) => (one.id === folder ? { ...one, standing } : one)));
  }

  /** A new copy is another one of the board, come back: that one is where the copy is, and the copy is there no more. */
  async turnsOutToBe(copy: string, other: string): Promise<void> {
    const { directory } = repositoryIn(copy, 'ready');
    const back: KnownRepository = { ...this.find(other), directory, standing: 'ready' };
    const others = this.repositories.filter(({ id }) => id !== copy);
    await this.boardIs(others.map((one) => (one.id === other ? back : one)));
  }

  /** What the server answers from now on when it is sent something there. */
  answersWith(path: string, answer: unknown): void {
    this.answers[path] = answer;
    if (this.opened) this.services.http.nowAnswers(path, answer);
  }

  /** The server may be asked about a repository that is on no board yet, or that came to it just now. */
  knowsOf(repository: KnownRepository): void {
    this.answersWith(`/api/project?in=${repository.id}`, this.projectOf(repository));
    this.answersWith(`/api/models?in=${repository.id}`, this.there.models);
  }

  settles(): Promise<unknown> {
    return settle();
  }

  // What there is of it

  get services(): FakeServices {
    return this.app.services;
  }

  get stores(): AppStores {
    return this.app.stores;
  }

  /** What the server has of all repositories together, with none of them named. */
  get projectOfAll() {
    return { ...this.there.project, repository: null, directory: null, trust: null };
  }

  find(folder: string): KnownRepository {
    const found = this.there.repositories.find(({ id }) => id === folder);
    if (!found) throw new Error(`No repository of the board is in "${folder}".`);
    return found;
  }

  get repositories(): readonly KnownRepository[] {
    return this.there.repositories;
  }

  private get app() {
    if (this.opened === null) throw new Error('No step before this one opens the app by itself.');
    return this.opened;
  }

  private answerAnew(): void {
    for (const [path, answer] of Object.entries(this.all)) {
      this.services.http.nowAnswers(path, answer);
    }
  }

  /** Every address that the app may read. The branch of a repository is called for its folder. */
  private get all(): Answers {
    const { repositories, models } = this.there;
    const [only, ...others] = repositories;
    const each = repositories.flatMap((repository) => [
      [`/api/project?in=${repository.id}`, this.projectOf(repository)],
      [`/api/models?in=${repository.id}`, models],
    ]);
    const isOnly = only !== undefined && others.length === 0;
    return {
      ...this.there.answers,
      ...this.answers,
      ...Object.fromEntries(each),
      '/api/project': isOnly ? this.projectOf(only) : { ...this.projectOfAll, baseBranch: null },
    };
  }

  private projectOf({ id, name, directory, standing }: KnownRepository) {
    const isGiven = standing === 'ready';
    const knownAs = this.mayBe.get(id);
    return {
      ...this.there.project,
      repository: name,
      directory,
      baseBranch: `main-of-${id}`,
      trust: { isGiven, brings: isGiven ? null : NOTHING, ...(knownAs && { knownAs }) },
    };
  }
}
