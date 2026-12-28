import type { KnownRepository } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { AddressBar } from '../../services/browser/address-bar';
import type { SessionMemory } from '../../services/browser/session-memory';
import type { RepositoriesStore } from './repositories-store';

/** Which repository this tab was opened in, for as long as the tab is. */
const OPENED_IN = 't-flow.opened-in';
/** What the address that `t-flow start` opens calls it: `/?in=switchyard`. */
const IN = 'in';

/**
 * The repository the app was opened in, which the board marks no work of and new work goes to. The
 * address says it once, and this tab remembers it. A tab that was opened in none is in the only one
 * there is, and in none where there are several.
 */
export class HereStore {
  private readonly openedIn: string | null;

  constructor(
    address: Pick<AddressBar, 'read' | 'replace'>,
    memory: Pick<SessionMemory, 'recall' | 'remember'>,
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

  /** `null`: the app was opened in none, or it is not known yet. */
  get repository(): KnownRepository | null {
    const opened = this.openedIn === null ? null : this.repositories.find(this.openedIn);
    if (opened) return opened;
    const [only, ...others] = this.repositories.known ?? [];
    return only && others.length === 0 ? only : null;
  }

  /** The id to name it by to the server. `null`: there is nothing to name. */
  get naming(): string | null {
    return this.repositories.naming(this.repository?.id ?? null);
  }

  /** The repository with this id, when it is another than this one. */
  elsewhere(id: string): KnownRepository | null {
    return id === this.repository?.id ? null : this.repositories.find(id);
  }
}
