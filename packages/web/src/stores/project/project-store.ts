import type { Project, ServerEvent } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';

/** The repository this server runs in, and the counts in the frame around every view. */
export class ProjectStore {
  project: Project | null = null;
  private readonly copy: LiveCopy<Project, Project>;
  private stops: (() => void)[] = [];

  constructor(
    api: Pick<TFlowApi, 'project'>,
    private readonly link: Pick<LinkStore, 'whenLinked' | 'hear'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
    this.copy = new LiveCopy({ load: () => api.project(), take: this.take, apply: this.take });
  }

  mount(): void {
    this.stops = [this.link.whenLinked(() => void this.copy.refresh()), this.link.hear(this.heard)];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  private heard = (event: ServerEvent): void => {
    if (event.type === 'project') this.copy.hear(event.data);
  };

  private take = (project: Project): void => {
    this.project = project;
  };
}
