import type { Flow, Stage, Step } from '@t-flow/contract';

/** One step on the way through a flow: where it comes in the order, and the stage it is part of. */
export interface Place {
  index: number;
  stage: Stage;
  step: Step;
}

/**
 * The steps of a flow in the order work takes them, whatever the flow's shape. It answers what
 * comes next and where a request for changes leads, and knows no stage or step by name.
 */
export class FlowCourse {
  readonly places: readonly Place[];

  constructor(flow: Flow) {
    this.places = flow.stages
      .flatMap((stage) => stage.steps.map((step) => ({ stage, step })))
      .map((place, index) => ({ index, ...place }));
  }

  get first(): Place {
    return this.at(0);
  }

  get last(): Place {
    return this.at(this.places.length - 1);
  }

  at(index: number): Place {
    const place = this.places[index];
    if (!place) throw new RangeError(`This flow has no step ${index + 1}.`);
    return place;
  }

  /** The step after this one, or `null` when this is the last. */
  after(place: Place): Place | null {
    return this.places[place.index + 1] ?? null;
  }

  /**
   * Where a request for changes at this step sends the work: the first step of the stage the
   * step names. `null`: the step never sends work back.
   */
  returnFrom(place: Place): Place | null {
    const stageId = place.step.changesReturnTo;
    if (stageId === null) return null;
    return this.places.find((candidate) => candidate.stage.id === stageId) ?? null;
  }
}
