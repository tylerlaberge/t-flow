import type { KnownRepository, ServerEvent } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';

/** Why nothing happens to a repository's work now: the human has not trusted it, or it is gone. */
export interface Hold {
  repository: KnownRepository;
  why: 'not-trusted' | 'not-there';
  /** The same in a sentence. */
  inWords: string;
}

/** The repositories on the board, in the order T-Flow was opened in them, kept current. */
export class RepositoriesStore {
  /** `null`: not read yet. */
  known: KnownRepository[] | null = null;
  /** Settles once the server was last asked for them, whatever came of it. */
  read: Promise<unknown> = Promise.resolve();
  private readonly copy: LiveCopy<KnownRepository[], KnownRepository[]>;
  private stops: (() => void)[] = [];

  constructor(
    api: Pick<TFlowApi, 'repositories'>,
    private readonly link: Pick<LinkStore, 'whenLinked' | 'hear'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
    this.copy = new LiveCopy({
      load: () => api.repositories(),
      take: this.take,
      apply: this.take,
    });
  }

  mount(): void {
    this.stops = [this.link.whenLinked(this.refresh), this.link.hear(this.heard)];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /** True once it is known that T-Flow was never opened in a repository. */
  get areNone(): boolean {
    return this.known?.length === 0;
  }

  /** True when a thing has to say which one it is in. */
  get areSeveral(): boolean {
    return (this.known?.length ?? 0) > 1;
  }

  /** Those that agents run in, and that take new work. */
  get ready(): KnownRepository[] {
    return (this.known ?? []).filter(({ standing }) => standing === 'ready');
  }

  find(id: string): KnownRepository | null {
    return this.known?.find((repository) => repository.id === id) ?? null;
  }

  /** Has one that was put on the board just now, though the server has not told everybody of it yet. */
  include(added: KnownRepository): void {
    const known = this.known ?? [];
    const isThere = known.some(({ id }) => id === added.id);
    this.known = isThere
      ? known.map((one) => (one.id === added.id ? added : one))
      : [...known, added];
  }

  /** What to call one among the others: its name, and its id too where two have the same name. */
  labelOf({ id, name }: KnownRepository): string {
    const isShared = this.known?.some((other) => other.name === name && other.id !== id);
    return isShared ? `${name} · ${id}` : name;
  }

  /** The same in two parts, for where there is no room for all of it: whose it is says less than what it is called. */
  labelPartsOf(repository: KnownRepository): { owner: string; name: string } {
    const label = this.labelOf(repository);
    const at = Math.max(0, repository.name.lastIndexOf('/'));
    return { owner: label.slice(0, at), name: label.slice(at) };
  }

  /** The id to name a repository by to the server. `null` while there is one: it need not be told. */
  naming(id: string | null): string | null {
    return this.areSeveral ? id : null;
  }

  /**
   * What holds up the work of a repository. `null`: nothing does. Where agents run in none, the work
   * of one that is still to be trusted is shown as it was left: that is what the human is asked about.
   */
  holdOn(id: string): Hold | null {
    const repository = this.find(id);
    switch (repository?.standing) {
      case 'not-there': {
        const inWords = `Its repository is not at ${repository.directory}`;
        return { repository, why: 'not-there', inWords };
      }
      case 'not-trusted': {
        if (this.ready.length === 0) return null;
        const inWords = 'You have not trusted this repository yet';
        return { repository, why: 'not-trusted', inWords };
      }
      default:
        return null;
    }
  }

  private refresh = (): void => {
    this.read = this.copy.refresh();
  };

  private heard = (event: ServerEvent): void => {
    if (event.type === 'repositories') this.copy.hear(event.data.repositories);
  };

  private take = (repositories: KnownRepository[]): void => {
    this.known = repositories;
  };
}
