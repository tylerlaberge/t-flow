import type { KnownRepository } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { ProjectStore } from '../project/project-store';
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';
import type { LinkedRepositoryStore, LinkNote } from './linked-repository-store';

/** A line of the list of repositories. */
export interface RepositoryOption {
  /** The repository's id. Empty for the line that stands for picking none yet. */
  value: string;
  label: string;
}

interface RepositoryChoiceStores {
  repositories: Pick<RepositoriesStore, 'ready' | 'labelOf' | 'naming'>;
  here: Pick<HereStore, 'repository'>;
  project: Pick<ProjectStore, 'project'>;
}

/**
 * Which repository new work goes to: the one the human picked, or else the one its link is of, or else
 * the one the app was opened in. Where that one takes none, or there is none, they have to pick.
 */
export class RepositoryChoiceStore {
  private picked: string | null = null;
  /** One that was put on the board for this work, which is picked once the human trusts it. */
  private awaited: string | null = null;
  /** The branch that is checked out in a repository elsewhere, once it was asked for. */
  private branchElsewhere: { of: string; name: string | null } | null = null;

  constructor(
    private readonly api: Pick<TFlowApi, 'project'>,
    private readonly stores: RepositoryChoiceStores,
    private readonly linked: Pick<LinkedRepositoryStore, 'goes' | 'noteFor'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The repository the work goes to. `null`: the human has to pick one first. */
  get repository(): KnownRepository | null {
    if (this.isPicked) return this.chosen;
    const goes = this.linked.goes;
    return goes === null ? this.ready(this.stores.here.repository?.id ?? null) : goes.to;
  }

  /** The id to name it by to the server. */
  get naming(): string | null {
    return this.stores.repositories.naming(this.repository?.id ?? null);
  }

  /** What there is to say of the repository of the link, where the work is not going there by itself. */
  get note(): LinkNote | null {
    return this.linked.noteFor(this.chosen);
  }

  /** Those that take work: the ones that are there, and that the human trusts. */
  get options(): RepositoryOption[] {
    const { ready, labelOf } = this.stores.repositories;
    const none = this.repository === null ? [{ value: '', label: 'Pick a repository' }] : [];
    return [
      ...none,
      ...ready.map((repository) => ({ value: repository.id, label: labelOf(repository) })),
    ];
  }

  /** The branch that new work starts from there. `null`: not known yet. */
  get baseBranch(): string | null {
    const id = this.repository?.id;
    if (id === undefined) return null;
    if (id === this.stores.here.repository?.id) {
      return this.stores.project.project?.baseBranch ?? null;
    }
    return this.branchElsewhere?.of === id ? this.branchElsewhere.name : null;
  }

  pick(id: string): void {
    this.picked = id === '' ? null : id;
    this.awaited = null;
  }

  /** Picks one as soon as work can go there. Until then everything stays as it is. */
  pickOnceReady(id: string): void {
    this.awaited = id;
  }

  /** Back to none, for a form that opens afresh. */
  clear(): void {
    this.pick('');
  }

  /** Reads which branch is checked out there, for one that nothing is known of yet. */
  async readBranch(): Promise<void> {
    const id = this.repository?.id;
    if (id === undefined || id === this.stores.here.repository?.id) return;
    try {
      const { baseBranch } = await this.api.project(this.stores.repositories.naming(id));
      this.keepBranch(id, baseBranch);
    } catch {
      // The form then says nothing of the branch: the work starts from it all the same.
    }
  }

  private get isPicked(): boolean {
    return this.picked !== null || this.ready(this.awaited) !== null;
  }

  /** The one the human picked. `null`: they picked none, or it takes no work any more. */
  private get chosen(): KnownRepository | null {
    return this.ready(this.awaited) ?? this.ready(this.picked);
  }

  private ready(id: string | null): KnownRepository | null {
    return this.stores.repositories.ready.find((repository) => repository.id === id) ?? null;
  }

  private keepBranch(of: string, name: string | null): void {
    this.branchElsewhere = { of, name };
  }
}
