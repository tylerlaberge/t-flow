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

/** Which flow new work will follow: the default, until the human picks another. */
export class FlowChoiceStore {
  /** The flow the human picked. `null`: the default. */
  private picked: string | null = null;

  constructor(private readonly flows: Pick<FlowsStore, 'all' | 'defaultFlow'>) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The flow the work will follow. `null`: there is none, or that is not known yet. */
  get flow(): Flow | null {
    const picked = this.flows.all.find((flow) => flow.id === this.picked);
    return picked ?? this.flows.defaultFlow;
  }

  /** The flows to pick from. One flow is no choice: none are offered. */
  get options(): FlowOption[] {
    const flows = this.flows.all;
    if (flows.length < 2) return [];
    return flows.map((flow) => {
      const shape = new FlowShape(flow);
      return {
        id: flow.id,
        name: flow.name,
        isDefault: flow.id === this.flows.defaultFlow?.id,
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

  /** Moves the pick to the flow beside it, as the arrow keys of a radio group do. */
  step(by: 1 | -1): void {
    const flows = this.flows.all;
    const at = flows.findIndex((flow) => flow.id === this.flow?.id);
    const next = flows[(at + by + flows.length) % flows.length];
    if (next) this.picked = next.id;
  }

  /** Back to the default, for a form that opens afresh. */
  clear(): void {
    this.picked = null;
  }
}
