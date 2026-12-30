import type { KnownRepository } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';
import type { FlowChoiceStore } from './flow-choice-store';
import type { LinkLookupStore } from './link-lookup-store';

/** What the human can do so that work can go to the repository of the link. */
export type Remedy =
  /** Put it on the board. `folder`: what its folder is called, most likely. */
  { to: 'add'; folder: string } | { to: 'trust'; repository: string };

/** What the form says of the repository of the link, where the work does not go there by itself. */
export interface LinkNote {
  text: string;
  remedy: Remedy | null;
}

/** Where work from the link goes by itself: to a repository of the board, or to none, and why. */
type Goes = { to: KnownRepository } | { to: null; why: string; remedy: Remedy | null };

interface LinkedRepositoryStores {
  repositories: Pick<RepositoriesStore, 'find'>;
  here: Pick<HereStore, 'repository'>;
}

/**
 * The repository that the link of new work is of. Work goes there by itself where it can. Where it
 * cannot, it goes to none: it never starts in another repository because the right one was missing.
 */
export class LinkedRepositoryStore {
  constructor(
    private readonly stores: LinkedRepositoryStores,
    private readonly lookup: Pick<LinkLookupStore, 'found' | 'repository'>,
    private readonly flowChoice: Pick<FlowChoiceStore, 'flow'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** `null`: the flow takes no link, or there is none that names a repository, to say where the work goes. */
  get goes(): Goes | null {
    const { found, repository: named } = this.lookup;
    const takesLink = this.flowChoice.flow?.input === 'link';
    if (found === null || named === null || !takesLink) return null;

    const known = named.known.flatMap((id) => this.stores.repositories.find(id) ?? []);
    const ready = known.filter(({ standing }) => standing === 'ready');
    const here = ready.find(({ id }) => id === this.stores.here.repository?.id);
    const [first, ...others] = ready;
    if (first && (here || others.length === 0)) return { to: here ?? first };

    const none = (why: string, remedy: Remedy | null = null): Goes => ({ to: null, why, remedy });
    if (first) return none(', which is on your board more than once. Pick the one you mean.');
    const untrusted = known.find(({ standing }) => standing === 'not-trusted');
    if (untrusted) {
      const remedy: Remedy = { to: 'trust', repository: untrusted.id };
      return none(', which you have not trusted yet.', remedy);
    }
    if (known[0]) return none(`, which is not at ${known[0].directory} now.`);
    const folder = named.name.slice(named.name.lastIndexOf('/') + 1);
    return none(', which is not on your board.', { to: 'add', folder });
  }

  /** What to say of it. `chosen`: the repository that the human picked themselves, if they did. */
  noteFor(chosen: KnownRepository | null): LinkNote | null {
    const { goes } = this;
    const { found, repository: named } = this.lookup;
    if (goes === null || found === null || named === null) return null;
    const where = `${found.name} is in ${named.name}`;
    if (chosen === null) {
      return goes.to === null ? { text: `${where}${goes.why}`, remedy: goes.remedy } : null;
    }
    const isThere = named.known.includes(chosen.id) || named.name === chosen.name;
    return isThere ? null : { text: `${where}. The work goes to ${chosen.name}.`, remedy: null };
  }
}
