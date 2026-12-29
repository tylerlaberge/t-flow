import type { Flow } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { FlowShape } from '../flows/flow-shape';
import type { FlowsStore } from '../flows/flows-store';
import { timelineOfFlow } from '../timeline/flow-timeline';
import type { Timeline } from '../timeline/timeline';

/** A flow to pick, drawn with its own shape. */
export interface FlowOption {
  id: string;
  name: string;
  isDefault: boolean;
  /** `5 stages · 4 gates` */
  summary: string;
  /** What the form will ask for when this flow is picked: `takes a link`. */
  takes: string;
  isPicked: boolean;
  timeline: Timeline;
}

/**
 * Which flow new work will follow: the one that work in its repository follows by itself, until the human
 * picks another. Only the flows for that repository are there to pick.
 */
export class FlowChoiceStore {
  /** The flow the human picked. `null`: none. */
  private picked: string | null = null;

  constructor(
    private readonly flows: Pick<FlowsStore, 'for' | 'followedIn'>,
    /** The name of the repository the work goes to. `null`: the human has to pick one first. */
    private readonly repository: () => string | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The flow the work will follow. `null`: none is for its repository, or that is not known yet. */
  get flow(): Flow | null {
    const picked = this.all.find((flow) => flow.id === this.picked);
    return picked ?? this.unpicked;
  }

  /** The flow the human picked, though the work may go where that one is not for. `null`: none. */
  get pickedAnywhere(): Flow | null {
    return this.flows.for(null).find((flow) => flow.id === this.picked) ?? null;
  }

  private get all(): Flow[] {
    return this.flows.for(this.repository());
  }

  private get unpicked(): Flow | null {
    return this.flows.followedIn(this.repository());
  }

  /** The flows to pick from. One flow is no choice: none are offered. */
  get options(): FlowOption[] {
    const flows = this.all;
    if (flows.length < 2) return [];
    return flows.map((flow) => {
      const shape = new FlowShape(flow);
      return {
        id: flow.id,
        name: flow.name,
        isDefault: flow.id === this.unpicked?.id,
        summary: shape.summary,
        takes: `takes ${shape.takes}`,
        isPicked: flow.id === this.flow?.id,
        timeline: timelineOfFlow(flow),
      };
    });
  }

  pick(id: string): void {
    this.picked = id;
  }

  /** Keeps the flow that the form asks for now: what is written into the form is written for that one. */
  keep(): void {
    this.picked = this.flow?.id ?? this.picked;
  }

  /** Moves the pick to the flow beside it, as the arrow keys of a radio group do. */
  step(by: 1 | -1): void {
    const flows = this.all;
    const at = flows.findIndex((flow) => flow.id === this.flow?.id);
    const next = flows[(at + by + flows.length) % flows.length];
    if (next) this.picked = next.id;
  }

  /** Back to none, for a form that opens afresh. */
  clear(): void {
    this.picked = null;
  }
}
