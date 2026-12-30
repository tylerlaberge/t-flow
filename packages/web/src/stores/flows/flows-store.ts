import type { Flow, Flows, ServerEvent } from '@t-flow/contract';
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

  /** The flow that new work follows unless another is picked. `null`: there is none, or that is not known yet. */
  get defaultFlow(): Flow | null {
    return this.all.find((flow) => flow.default) ?? this.all[0] ?? null;
  }

  private heard = (event: ServerEvent): void => {
    if (event.type === 'flows') this.copy.hear(event.data);
  };

  private take = (flows: Flows): void => {
    this.flows = flows;
  };
}
