import type { KnownRepository } from '@t-flow/contract';
import { makeAutoObservable, reaction } from 'mobx';
import type { AddressBar } from '../../services/browser/address-bar';
import type { SessionMemory } from '../../services/browser/session-memory';
import type { RepositoriesStore } from './repositories-store';

/** Which repository this tab was opened in, for as long as the tab is. */
const OPENED_IN = 't-flow.opened-in';
/** What the address that `t-flow start` opens calls it: `/?in=switchyard`. */
const IN = 'in';

/**
 * The repository the app was opened in, which the top bar names and new work goes to. The
 * address says it once, and this tab remembers it. A tab that was opened in none is in the only one
 * there is, and in none where there are several.
 *
 * A repository that was new to the board may turn out to be another one of it, come back in a new copy.
 * The new one is there no more then, and the tab is in the other, which is at the same place.
 */
export class HereStore {
  private openedIn: string | null;
  /** Where that repository is on this machine, once the board has said so. */
  private place: string | null = null;
  private stop: () => void = () => {};

  constructor(
    address: Pick<AddressBar, 'read' | 'replace'>,
    private readonly memory: Pick<SessionMemory, 'recall' | 'remember'>,
    private readonly repositories: Pick<RepositoriesStore, 'known' | 'find' | 'naming'>,
  ) {
    const opened = new URL(address.read(), 'http://t-flow.local');
    const named = opened.searchParams.get(IN);
    if (named !== null) {
      memory.remember(OPENED_IN, named);
      opened.searchParams.delete(IN);
      address.replace(`${opened.pathname}${opened.search}`);
    }
    this.openedIn = named ?? memory.recall(OPENED_IN);
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = reaction(() => this.opened, this.follow, { fireImmediately: true });
  }

  dispose(): void {
    this.stop();
  }

  /** `null`: the app was opened in none, or it is not known yet. */
  get repository(): KnownRepository | null {
    if (this.opened) return this.opened;
    const [only, ...others] = this.repositories.known ?? [];
    return only && others.length === 0 ? only : null;
  }

  /** What to name it by while the repositories are not known yet: what this tab was opened with, if anything. */
  get namingEarly(): string | null {
    return this.openedIn;
  }

  /** The id to name it by to the server. `null`: there is nothing to name. */
  get naming(): string | null {
    return this.repositories.naming(this.repository?.id ?? null);
  }

  /** Has this tab stay in the one it is in, while that is the only one there is and another is to come. */
  stay(): void {
    const { repository } = this;
    if (this.openedIn !== null || repository === null) return;
    this.openedIn = repository.id;
    this.memory.remember(OPENED_IN, repository.id);
  }

  /** The repository with this id, when it is another than this one. */
  elsewhere(id: string): KnownRepository | null {
    return id === this.repository?.id ? null : this.repositories.find(id);
  }

  /** The one this tab was opened in, or the one that has turned out to be. */
  private get opened(): KnownRepository | null {
    if (this.openedIn === null) return null;
    const atItsPlace = () =>
      this.repositories.known?.find(({ directory }) => directory === this.place) ?? null;
    return this.repositories.find(this.openedIn) ?? atItsPlace();
  }

  private follow(opened: KnownRepository | null): void {
    if (opened === null) return;
    this.place = opened.directory;
    if (opened.id === this.openedIn) return;
    this.openedIn = opened.id;
    this.memory.remember(OPENED_IN, opened.id);
  }
}
