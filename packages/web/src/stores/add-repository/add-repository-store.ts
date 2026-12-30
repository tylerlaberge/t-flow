import type { KnownRepository, OpenedRepository } from '@t-flow/contract';
import { makeAutoObservable, when } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { AddWorkStore } from '../add-work/add-work-store';
import type { LinkStore } from '../link/link-store';
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';
import type { TrustStore } from '../trust/trust-store';

interface AddRepositoryStores {
  link: Pick<LinkStore, 'canAct'>;
  repositories: Pick<RepositoriesStore, 'known' | 'ready' | 'include'>;
  here: Pick<HereStore, 'repository' | 'stay'>;
  trust: Pick<TrustStore, 'ask' | 'isAsked'>;
  addWork: Pick<AddWorkStore, 'pickRepository'>;
}

/**
 * The question which folder to put on the board. The repository in it is there at once, and the human is
 * asked whether they trust it. New work that is being written then goes there.
 */
export class AddRepositoryStore {
  isOpen = false;
  /** The folder, as typed. */
  folder = '';
  isAdding = false;
  /** Why the folder was not taken, in the server's words. */
  refusal: string | null = null;
  /** The repository that was added, while there is something to be read about it. */
  private added: OpenedRepository | null = null;
  /** Which opening of the question this is: an answer to one that was shut opens nothing. */
  private opening = 0;

  constructor(
    private readonly api: Pick<TFlowApi, 'openRepository'>,
    private readonly stores: AddRepositoryStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** `likely`: what the folder is called, if that can be guessed. */
  open(likely = ''): void {
    this.isOpen = true;
    this.folder = `${this.beside}${likely}`;
    this.refusal = null;
    this.added = null;
    this.opening += 1;
  }

  /** Shuts the question. One that was added is on the board all the same. */
  close(): void {
    if (this.told.length > 0) {
      this.goOn();
      return;
    }
    this.isOpen = false;
    this.opening += 1;
  }

  write(folder: string): void {
    this.folder = folder;
    this.refusal = null;
  }

  get canAdd(): boolean {
    return this.stores.link.canAct && !this.isAdding && this.folder.trim() !== '';
  }

  /** What came of adding it that the human should know, a line for each thing: a file that is not read. */
  get told(): string[] {
    const { told = [], lacks = [] } = this.added ?? {};
    return told.filter((line) => !lacks.includes(line));
  }

  /** Does what the question is there for now: adds the folder, or goes on once all was read. */
  send(): void {
    if (this.told.length > 0) this.goOn();
    else void this.add();
  }

  private async add(): Promise<void> {
    if (!this.canAdd) return;
    const { opening } = this;
    this.adding(true);
    // Before there are two: the one that this tab is in is the only one until then.
    this.stores.here.stay();
    try {
      this.take(await this.api.openRepository(this.folder.trim()), opening);
    } catch (error) {
      if (opening === this.opening) this.refused(error);
    } finally {
      this.adding(false);
    }
  }

  private take(added: OpenedRepository, opening: number): void {
    if (added.repository) this.stores.repositories.include(added.repository);
    if (opening !== this.opening) return;
    this.added = added;
    if (this.told.length === 0) this.goOn();
  }

  /** On to the question whether they trust it, and to the work that waits for it. */
  private goOn(): void {
    const repository = this.added?.repository ?? null;
    this.added = null;
    this.close();
    if (repository === null) return;
    const { trust } = this.stores;
    if (repository.standing === 'not-trusted') void trust.ask(repository.id);
    when(
      () => !trust.isAsked,
      () => this.pick(repository),
    );
  }

  /**
   * Has the work go to the one that was added, if it takes work: the human may have left the question for
   * later. It may be another one of the board by now, come back in this copy, and is at the same place.
   */
  private pick({ id, directory }: KnownRepository): void {
    const { ready } = this.stores.repositories;
    const added =
      ready.find((known) => known.id === id) ??
      ready.find((known) => known.directory === directory);
    if (added) this.stores.addWork.pickRepository(added.id);
  }

  /** The folder that the repository the human is in is in: others are mostly next to it. */
  private get beside(): string {
    const { here, repositories } = this.stores;
    const near = (here.repository ?? repositories.known?.[0])?.directory;
    return near === undefined ? '~/' : near.slice(0, near.lastIndexOf('/') + 1);
  }

  private adding(isAdding: boolean): void {
    this.isAdding = isAdding;
    if (isAdding) this.refusal = null;
  }

  private refused(error: unknown): void {
    this.refusal = error instanceof ApiRefusal ? error.message : 'The server could not be reached.';
  }
}
