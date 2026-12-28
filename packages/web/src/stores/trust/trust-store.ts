import type { Brought } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { PermissionsReading } from '../project/permissions-reading';
import type { ProjectStore } from '../project/project-store';

interface TrustStores {
  link: Pick<LinkStore, 'canAct'>;
  project: Pick<ProjectStore, 'project'>;
}

/**
 * The question whether the human trusts this repository, which stands before everything else
 * until they do. There is one answer to give: whoever does not trust it stops T-Flow.
 */
export class TrustStore {
  isGiving = false;
  /** Why the answer was not taken, in the server's words. */
  refusal: string | null = null;

  constructor(
    private readonly api: Pick<TFlowApi, 'trust'>,
    private readonly stores: TrustStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** True while the question is open. Nothing else in the app may be done then. */
  get isAsked(): boolean {
    return this.stores.project.project?.trust.isGiven === false;
  }

  get repository(): string {
    return this.stores.project.project?.repository ?? '';
  }

  /** What the repository brings, for the human to read before they answer. */
  get brings(): Brought | null {
    return this.stores.project.project?.trust.brings ?? null;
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

  /** Trusts the repository. The question goes when the server says that it is so. */
  async give(): Promise<void> {
    if (!this.canGive) return;
    this.giving(true);
    try {
      await this.api.trust();
    } catch (error) {
      this.refused(error);
    } finally {
      this.giving(false);
    }
  }

  private giving(isGiving: boolean): void {
    this.isGiving = isGiving;
    if (isGiving) this.refusal = null;
  }

  private refused(error: unknown): void {
    this.refusal = error instanceof ApiRefusal ? error.message : 'The server could not be reached.';
  }
}
