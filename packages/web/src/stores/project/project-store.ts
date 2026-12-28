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
  here: Pick<HereStore, 'naming' | 'namingEarly'>;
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
    const { link } = this.stores;
    this.stops = [
      link.whenLinked(() => void this.copy.refresh()),
      link.hear(this.heard),
      // What is told of a repository that went away, came back or is trusted now is another thing.
      reaction(
        () => this.standings,
        (_, before) => {
          // Once they are known for the first time, what was read of ours is right already.
          if (before !== null && this.project) void this.copy.refresh();
        },
      ),
    ];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /**
   * Which one is ours, and how each stands: that is told of ours as well, since it may be another one,
   * whose copy is gone. `null`: it is not known yet.
   */
  private get standings(): string | null {
    const { repositories, here } = this.stores;
    if (repositories.known === null) return null;
    const all = repositories.known.map(({ id, standing }) => `${id}:${standing}`);
    return [here.naming, ...all].join(' ');
  }

  /**
   * It is asked for along with everything else, so that nothing on the page waits for a later answer: by
   * the repository that this tab was opened with. That may be none, or gone: then the repositories say
   * which to ask about.
   */
  private load = async (): Promise<Project> => {
    const { repositories, here } = this.stores;
    if (repositories.known === null) {
      const early = await this.api.project(here.namingEarly).catch(() => null);
      if (early !== null) return early;
      await repositories.read;
    }
    return this.api.project(here.naming);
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
