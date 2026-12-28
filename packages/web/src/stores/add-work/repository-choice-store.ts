import type { KnownRepository } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { ProjectStore } from '../project/project-store';
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';

/** A line of the list of repositories. */
export interface RepositoryOption {
  /** The repository's id. Empty for the line that stands for picking none yet. */
  value: string;
  label: string;
}

interface RepositoryChoiceStores {
  repositories: Pick<
    RepositoriesStore,
    'known' | 'ready' | 'areSeveral' | 'labelOf' | 'find' | 'naming'
  >;
  here: Pick<HereStore, 'repository'>;
  project: Pick<ProjectStore, 'project'>;
}

/**
 * Which repository new work goes to: the one the app was opened in, until the human picks another.
 * Where that one takes none, or there is none, they have to pick.
 */
export class RepositoryChoiceStore {
  private picked: string | null = null;
  /** The branch that is checked out in the picked repository, once it was asked for. */
  private pickedBranch: { of: string; name: string | null } | null = null;

  constructor(
    private readonly api: Pick<TFlowApi, 'project'>,
    private readonly stores: RepositoryChoiceStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The repository the work goes to. `null`: the human has to pick one first. */
  get repository(): KnownRepository | null {
    const { ready } = this.stores.repositories;
    const id = this.picked ?? this.stores.here.repository?.id;
    return ready.find((repository) => repository.id === id) ?? null;
  }

  /** The id to name it by to the server. */
  get naming(): string | null {
    return this.stores.repositories.naming(this.repository?.id ?? null);
  }

  /** False while there is only one: there is nothing to pick. */
  get isOffered(): boolean {
    return this.stores.repositories.areSeveral;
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
    return this.pickedBranch?.of === id ? this.pickedBranch.name : null;
  }

  pick(id: string): void {
    this.picked = id === '' ? null : id;
    void this.readBranch(id);
  }

  /** Back to the one the app was opened in, for a form that opens afresh. */
  clear(): void {
    this.picked = null;
  }

  private async readBranch(id: string): Promise<void> {
    if (id === '' || id === this.stores.here.repository?.id) return;
    try {
      const { baseBranch } = await this.api.project(this.stores.repositories.naming(id));
      this.keepBranch(id, baseBranch);
    } catch {
      // The form then says nothing of the branch: the work starts from it all the same.
    }
  }

  private keepBranch(of: string, name: string | null): void {
    this.pickedBranch = { of, name };
  }
}
