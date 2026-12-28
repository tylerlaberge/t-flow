import type { Flow, Step } from '@t-flow/contract';
import type { ModelsStore } from '../models/models-store';
import { timelineOfFlow } from '../timeline/flow-timeline';
import { doerName, type Timeline } from '../timeline/timeline';
import { FlowShape } from './flow-shape';

/** Where a request for changes at a step leads. */
export type GoesBack = { kind: 'no-gate' } | { kind: 'cannot' } | { kind: 'to'; stage: string };

/** One step of a flow, as a row of its table. */
export interface StepRow {
  key: string;
  /** Set on the first step of each stage: the cell that spans the stage's rows. */
  stage: { name: string; number: number; steps: number } | null;
  doer: Step['by'];
  who: string;
  name: string;
  guidance: string;
  goesBack: GoesBack;
}

/** A flow by itself, in everything that is said and drawn of it: its shape, its steps, its words. */
export class FlowDrawing {
  private readonly shape: FlowShape;

  constructor(
    private readonly flow: Flow,
    private readonly models: Pick<ModelsStore, 'nameOf'>,
  ) {
    this.shape = new FlowShape(flow);
  }

  get name(): string {
    return this.flow.name;
  }

  /** `5 stages · 8 steps · 4 gates` */
  get summary(): string {
    return this.shape.fullSummary;
  }

  get description(): string {
    return this.flow.description;
  }

  /** What its work is given as when it is added: `Takes a GitHub issue`. */
  get takes(): { words: string; icon: 'issue' | 'message' } {
    return {
      words: `Takes ${this.shape.takes}`,
      icon: this.flow.input === 'issue' ? 'issue' : 'message',
    };
  }

  /** The model its work runs with, when it names one: `Runs with Haiku 5.5`. */
  get runsWith(): string | null {
    return this.flow.model === null ? null : `Runs with ${this.models.nameOf(this.flow.model)}`;
  }

  /** The repositories it is for, when it names any: `Only for ledger`. */
  get onlyFor(): string | null {
    const { repositories } = this.flow;
    if (repositories === null) return null;
    const last = repositories.at(-1);
    const others = repositories.slice(0, -1).join(', ');
    return `Only for ${others === '' ? last : `${others} and ${last}`}`;
  }

  get timeline(): Timeline {
    return timelineOfFlow(this.flow);
  }

  /** `Changes requested at any gate go back to Plan`, the stages set in heavier type. */
  get returns(): { lead: string; stages: string } | null {
    const [only, ...others] = this.shape.returnStages;
    if (only === undefined) return null;
    if (others.length === 0)
      return { lead: 'Changes requested at any gate go back to ', stages: only };
    const last = others.at(-1);
    const stages = `${[only, ...others.slice(0, -1)].join(', ')} or ${last}`;
    return { lead: 'By the gate they are requested at, changes go back to ', stages };
  }

  get steps(): StepRow[] {
    return this.shape.steps.map(({ stage, step }) => ({
      key: `${stage.id}:${step.id}`,
      stage:
        stage.steps[0] === step
          ? {
              name: stage.name,
              number: this.shape.stageNumber(stage.name),
              steps: stage.steps.length,
            }
          : null,
      doer: step.by,
      who: doerName(step.by),
      name: step.name,
      guidance: step.guidance.trim(),
      goesBack: this.goesBack(step),
    }));
  }

  private goesBack(step: Step): GoesBack {
    if (step.by === 'agent') return { kind: 'no-gate' };
    const stage = this.shape.returnStageOf(step);
    return stage ? { kind: 'to', stage: stage.name } : { kind: 'cannot' };
  }
}
