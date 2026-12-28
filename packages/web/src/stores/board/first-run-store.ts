import type { StartupCheck } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { FlowShape } from '../flows/flow-shape';
import type { FlowsStore } from '../flows/flows-store';
import type { ProjectStore } from '../project/project-store';
import type { HereStore } from '../repositories/here-store';
import { timelineOfFlow } from '../timeline/flow-timeline';
import type { Timeline } from '../timeline/timeline';

/** The flow that work here would follow, as the empty board draws it. */
export interface FirstRunFlow {
  name: string;
  summary: string;
  file: string;
  timeline: Timeline;
}

interface FirstRunStores {
  flows: Pick<FlowsStore, 'flows' | 'for' | 'followedIn'>;
  here: Pick<HereStore, 'repository'>;
  project: Pick<ProjectStore, 'project'>;
}

/** What the board shows before there is any work: the flow it would follow, and the checks at start-up. */
export class FirstRunStore {
  constructor(private readonly stores: FirstRunStores) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The name of the repository the app was opened in, where flows are for others only. `null`: it has one. */
  get lacksFlow(): string | null {
    const { flows, here } = this.stores;
    const name = here.repository?.name;
    return name !== undefined && flows.for(name).length === 0 ? name : null;
  }

  get flow(): FirstRunFlow | null {
    const flow = this.stores.flows.followedIn(this.stores.here.repository?.name ?? null);
    if (!flow) return null;
    return {
      name: flow.name,
      summary: new FlowShape(flow).summary,
      file: this.stores.flows.flows?.file ?? '',
      timeline: timelineOfFlow(flow),
    };
  }

  /** The checks the server made as it started, each with whether it passed. */
  get checks(): StartupCheck[] {
    return this.stores.project.project?.checks ?? [];
  }
}
