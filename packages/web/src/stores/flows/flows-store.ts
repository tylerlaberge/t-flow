import { type Flow, type Flows, flowIsFor, type ServerEvent } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { LinkStore } from '../link/link-store';
import { LiveCopy } from '../link/live-copy';

/** The flows the developer configures, read again whenever the flows file is saved. */
export class FlowsStore {
  flows: Flows | null = null;
  private readonly copy: LiveCopy<Flows, Flows>;
  private stops: (() => void)[] = [];

  constructor(
    api: Pick<TFlowApi, 'flows'>,
    private readonly link: Pick<LinkStore, 'whenLinked' | 'hear'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
    this.copy = new LiveCopy({ load: () => api.flows(), take: this.take, apply: this.take });
  }

  mount(): void {
    this.stops = [this.link.whenLinked(() => void this.copy.refresh()), this.link.hear(this.heard)];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /** Every flow, in the order of the file. */
  get all(): Flow[] {
    return this.flows?.flows ?? [];
  }

  /** True once it is known that there are no flows. */
  get isEmpty(): boolean {
    return this.flows !== null && this.flows.flows.length === 0;
  }

  /** The flows for a repository, by its name, in the order of the file. `null`: every flow. */
  for(repository: string | null): Flow[] {
    return repository === null ? this.all : this.all.filter((flow) => flowIsFor(flow, repository));
  }

  /**
   * The flow that new work in a repository follows unless another is picked: the default, or else the
   * first that is for it. `null`: none is, or that is not known yet.
   */
  followedIn(repository: string | null): Flow | null {
    const flows = this.for(repository);
    return flows.find((flow) => flow.default) ?? flows[0] ?? null;
  }

  private heard = (event: ServerEvent): void => {
    if (event.type === 'flows') this.copy.hear(event.data);
  };

  private take = (flows: Flows): void => {
    this.flows = flows;
  };
}
