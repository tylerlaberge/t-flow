import type { Flow, FlowInput, Stage, Step } from '@t-flow/contract';

/** One step of a flow, with the stage it belongs to. */
export interface StepInFlow {
  stage: Stage;
  step: Step;
}

/** Each input a flow can take, as it is named to a person. */
const NAMED: Record<FlowInput, string> = {
  issue: 'a GitHub issue',
  description: 'a description',
};

const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/**
 * A flow, read for its shape: how many stages, steps and gates, what follows a step, and where
 * a request for changes goes back to. Everything a screen says about a flow starts here, so
 * nothing depends on what a stage is called or how many there are.
 */
export class FlowShape {
  /** Every step, in the order the work goes through them. */
  readonly steps: StepInFlow[];

  constructor(readonly flow: Flow) {
    this.steps = flow.stages.flatMap((stage) => stage.steps.map((step) => ({ stage, step })));
  }

  /** The steps a human does. Each is a gate: the work stops there until the human says go. */
  get gates(): StepInFlow[] {
    return this.steps.filter(({ step }) => step.by === 'human');
  }

  /** What the flow's work is given as when it is added: `a GitHub issue`, `a description`. */
  get takes(): string {
    return NAMED[this.flow.input];
  }

  /** `5 stages · 4 gates` */
  get summary(): string {
    return `${this.stageCount} · ${this.gateCount}`;
  }

  /** `5 stages · 8 steps · 4 gates` */
  get fullSummary(): string {
    return `${this.stageCount} · ${counted(this.steps.length, 'step', 'steps')} · ${this.gateCount}`;
  }

  get stageCount(): string {
    return counted(this.flow.stages.length, 'stage', 'stages');
  }

  private get gateCount(): string {
    return counted(this.gates.length, 'gate', 'gates');
  }

  /** The place of a stage in the flow, from 1. */
  stageNumber(stageName: string): number {
    return this.flow.stages.findIndex((stage) => stage.name === stageName) + 1;
  }

  find(stageName: string, stepName: string): StepInFlow | null {
    return (
      this.steps.find(({ stage, step }) => stage.name === stageName && step.name === stepName) ??
      null
    );
  }

  /** The step that follows this one. `null`: it is the last. */
  after(at: StepInFlow): StepInFlow | null {
    return this.steps[this.placeOf(at) + 1] ?? null;
  }

  /** The first gate after this step. `null`: no gate is left. */
  nextGateAfter(at: StepInFlow): StepInFlow | null {
    const later = this.steps.slice(this.placeOf(at) + 1);
    return later.find(({ step }) => step.by === 'human') ?? null;
  }

  /**
   * True when a gate judges what the agent handed over: the step before it was the agent's.
   * A human's step that follows another of the human's has nothing to judge: it is theirs alone.
   */
  judgesAHandoff(at: StepInFlow): boolean {
    return this.steps[this.placeOf(at) - 1]?.step.by === 'agent';
  }

  /** Where a step is in the flow, counted from 0. A step is known by itself, not by its name. */
  private placeOf(at: StepInFlow): number {
    return this.steps.findIndex(({ step }) => step === at.step);
  }

  /** The stage a request for changes at this step goes back to. `null`: it cannot go back. */
  returnStageOf(step: Step): Stage | null {
    if (step.changesReturnTo === null) return null;
    return this.flow.stages.find((stage) => stage.id === step.changesReturnTo) ?? null;
  }

  /** The names of the stages changes go back to, each once, in the order of the flow. */
  get returnStages(): string[] {
    const returned = new Set(this.gates.map(({ step }) => this.returnStageOf(step)?.id));
    return this.flow.stages.filter((stage) => returned.has(stage.id)).map((stage) => stage.name);
  }
}
