import type { Brought, KnownAs, Project } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { PermissionsReading } from '../project/permissions-reading';
import type { ProjectStore } from '../project/project-store';
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';

interface TrustStores {
  link: Pick<LinkStore, 'canAct'>;
  project: Pick<ProjectStore, 'project'>;
  repositories: Pick<RepositoriesStore, 'find' | 'areSeveral' | 'naming'>;
  here: Pick<HereStore, 'repository' | 'naming'>;
}

/**
 * The question whether the human trusts a repository. In the one the app was opened in it stands
 * before everything else until they do. With others on the board it can be left for later, and is
 * asked again from the top bar. Of a repository elsewhere it is asked only when they want it to be.
 *
 * One that may be a repository of the board, come back in a new copy, has two answers: that it is, and
 * that it is another.
 */
export class TrustStore {
  isGiving = false;
  /** Why the answer was not taken, in the server's words. */
  refusal: string | null = null;
  /** True once the question about the repository the app was opened in was left for later. */
  private isLeft = false;
  /** The repository elsewhere that the human wants to be asked about, with what is told of it. */
  private picked: { id: string; project: Project | null } | null = null;

  constructor(
    private readonly api: Pick<TFlowApi, 'trust' | 'project'>,
    private readonly stores: TrustStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** True while the question is open. Nothing else in the app may be done then. */
  get isAsked(): boolean {
    return this.isAskedElsewhere || (this.isUntrustedHere && !this.isLeft);
  }

  /** True while it is still to be answered for the one the app was opened in, and is not open. */
  get isPutOff(): boolean {
    return this.isUntrustedHere && this.isLeft && !this.isAskedElsewhere;
  }

  /** There is a board to go on with meanwhile. With one repository there is not. */
  get canPutOff(): boolean {
    return this.stores.repositories.areSeveral;
  }

  get repository(): string {
    return this.subject?.repository ?? this.pickedOne?.name ?? '';
  }

  /** Where it is on this machine. */
  get directory(): string {
    return this.subject?.directory ?? this.pickedOne?.directory ?? '';
  }

  /** The repository of the board that this one may be. `null`: there is none. */
  get mayBe(): KnownAs | null {
    return this.subject?.trust?.knownAs ?? null;
  }

  /** What waits in that one. */
  get unfinishedThere(): string {
    const unfinished = this.mayBe?.unfinished ?? 0;
    if (unfinished === 0) return 'No work is unfinished there.';
    if (unfinished === 1) return '1 piece of work is unfinished there.';
    return `${unfinished} pieces of work are unfinished there.`;
  }

  /** What the repository brings, for the human to read before they answer. */
  get brings(): Brought | null {
    return this.subject?.trust?.brings ?? null;
  }

  /** True when it brings no hook and no MCP server. Of a file that was not read nobody can say so. */
  get bringsNoCommands(): boolean {
    const { brings } = this;
    if (brings === null || brings.unreadable.length > 0) return false;
    return brings.hooks.length === 0 && brings.mcpServers.length === 0;
  }

  /** What the developer's own settings let agents do without asking. */
  get permissions(): PermissionsReading | null {
    const permissions = this.stores.project.project?.permissions;
    return permissions ? new PermissionsReading(permissions) : null;
  }

  /** The answer waits until what is answered is on the screen, and a server is there to hear it. */
  get canGive(): boolean {
    return this.brings !== null && this.stores.link.canAct && !this.isGiving;
  }

  /** Asks about a repository elsewhere, once what it brings was read. */
  async ask(id: string): Promise<void> {
    if (id === this.stores.here.repository?.id) {
      this.askAgain();
      return;
    }
    this.pick({ id, project: null });
    try {
      const project = await this.api.project(this.stores.repositories.naming(id));
      if (this.picked?.id === id) this.pick({ id, project });
    } catch (error) {
      if (this.picked?.id === id) this.refused(error);
    }
  }

  /** Asks again about the one the app was opened in. */
  askAgain(): void {
    this.picked = null;
    this.isLeft = false;
    this.refusal = null;
  }

  /** Leaves the question for later. Nothing runs in the repository until it is answered. */
  putOff(): void {
    if (!this.canPutOff) return;
    if (this.isAskedElsewhere) this.picked = null;
    else this.isLeft = true;
    this.refusal = null;
  }

  /** Trusts the repository, as one of its own. The question goes when the server says that it is so. */
  give(): Promise<void> {
    return this.answer(null);
  }

  /** Trusts it as the repository it may be: that one goes on here, with all of its work. */
  giveAsTheSame(): Promise<void> {
    return this.answer(this.mayBe?.id ?? null);
  }

  private async answer(as: string | null): Promise<void> {
    if (!this.canGive) return;
    const { repositories, here } = this.stores;
    const naming = this.picked === null ? here.naming : repositories.naming(this.picked.id);
    this.giving(true);
    try {
      await this.api.trust(naming, as);
    } catch (error) {
      this.refused(error);
    } finally {
      this.giving(false);
    }
  }

  private get isUntrustedHere(): boolean {
    return this.stores.project.project?.trust?.isGiven === false;
  }

  private get pickedOne() {
    return this.picked === null ? null : this.stores.repositories.find(this.picked.id);
  }

  /** The question about a repository elsewhere ends once it is trusted, or is there no more. */
  private get isAskedElsewhere(): boolean {
    return this.pickedOne?.standing === 'not-trusted';
  }

  private get subject(): Project | null {
    return this.isAskedElsewhere ? (this.picked?.project ?? null) : this.stores.project.project;
  }

  private pick(picked: { id: string; project: Project | null }): void {
    this.picked = picked;
    this.refusal = null;
  }

  private giving(isGiving: boolean): void {
    this.isGiving = isGiving;
    if (isGiving) this.refusal = null;
  }

  private refused(error: unknown): void {
    this.refusal = error instanceof ApiRefusal ? error.message : 'The server could not be reached.';
  }
}
