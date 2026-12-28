import type { Project, ServerEvent } from '@t-flow/contract';
import { makeAutoObservable, reaction } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';

interface ProjectStores {
  link: Pick<LinkStore, 'whenLinked' | 'hear'>;
  repositories: Pick<RepositoriesStore, 'read' | 'known'>;
  here: Pick<HereStore, 'repository' | 'naming'>;
}

/** The repository the app was opened in, and the counts of the whole board in the frame. */
export class ProjectStore {
  project: Project | null = null;
  private readonly copy: LiveCopy<Project, Project>;
  private stops: (() => void)[] = [];

  constructor(
    private readonly api: Pick<TFlowApi, 'project'>,
    private readonly stores: ProjectStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
    this.copy = new LiveCopy({ load: this.load, take: this.take, apply: this.apply });
  }

  mount(): void {
    const { link, here } = this.stores;
    this.stops = [
      link.whenLinked(() => void this.copy.refresh()),
      link.hear(this.heard),
      // What is told of a repository that went away, came back or is trusted now is another thing.
      reaction(
        () => [here.naming, ...this.standings].join(' '),
        // Before the first reading there is nothing to read again.
        () => void (this.project && this.copy.refresh()),
      ),
    ];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /** How each one stands. It is told of ours too: that it may be another one, whose copy is gone. */
  private get standings(): string[] {
    return (this.stores.repositories.known ?? []).map(({ id, standing }) => `${id}:${standing}`);
  }

  /** Which repository to ask about is known once the repositories are. */
  private load = async (): Promise<Project> => {
    await this.stores.repositories.read;
    return this.api.project(this.stores.here.naming);
  };

  private heard = (event: ServerEvent): void => {
    if (event.type === 'project') this.copy.hear(event.data);
  };

  private take = (project: Project): void => {
    this.project = project;
  };

  /** What everybody hears names no repository where there are several: what was read of ours stays. */
  private apply = (heard: Project): void => {
    const ours = this.project;
    if (heard.repository !== null || ours === null) {
      this.project = heard;
      return;
    }
    const { repository, directory, baseBranch, trust, checks } = ours;
    this.project = { ...heard, repository, directory, baseBranch, trust, checks };
  };
}
