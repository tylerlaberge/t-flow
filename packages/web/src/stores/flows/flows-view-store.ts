import type { Flow, Step } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { Clipboard } from '../../services/browser/clipboard';
import type { ModelsStore } from '../models/models-store';
import type { ProjectStore } from '../project/project-store';
import { timelineOfFlow } from '../timeline/flow-timeline';
import { doerName, type Timeline } from '../timeline/timeline';
import type { WorksStore } from '../works/works-store';
import { FlowShape } from './flow-shape';
import type { FlowsStore } from './flows-store';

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

/** One configured flow, drawn and tabled. */
export interface FlowCard {
  id: string;
  name: string;
  isDefault: boolean;
  /** `5 stages · 8 steps · 4 gates · 2 on the board now` */
  summary: string;
  description: string;
  /** What its work is given as when it is added: `Takes a GitHub issue`. */
  takes: { words: string; icon: 'issue' | 'message' };
  /** The model its work runs with, when it names one: `Runs with Haiku 5.5`. */
  runsWith: string | null;
  timeline: Timeline;
  /** True for the first flow, which explains the two shapes once for all of them. */
  explainsShapes: boolean;
  /** `Changes requested at any gate go back to Plan`, the stages set in heavier type. */
  returns: { lead: string; stages: string } | null;
  /** Where the flow is in the flows file: `flows.github-issue`. */
  key: string;
  steps: StepRow[];
}

interface FlowsViewStores {
  flows: Pick<FlowsStore, 'flows' | 'all'>;
  works: Pick<WorksStore, 'all'>;
  project: Pick<ProjectStore, 'project'>;
  models: Pick<ModelsStore, 'nameOf'>;
}

/** The Flows view: what the flows file configures, read only. */
export class FlowsViewStore {
  constructor(
    private readonly clipboard: Pick<Clipboard, 'copy'>,
    private readonly stores: FlowsViewStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The flows file, by its path in the repository. */
  get file(): string {
    return this.stores.flows.flows?.file ?? '';
  }

  /** `3 flows` */
  get count(): string {
    const count = this.stores.flows.all.length;
    return `${count} ${count === 1 ? 'flow' : 'flows'}`;
  }

  /** What is wrong with the file on disk, when it is not valid. */
  get problem(): { title: string; message: string; issues: string[] } | null {
    const problem = this.stores.flows.flows?.problem;
    if (!problem) return null;
    return { title: `${this.file} is not valid`, message: problem.message, issues: problem.issues };
  }

  get cards(): FlowCard[] {
    return this.stores.flows.all.map((flow, place) => this.cardOf(flow, place === 0));
  }

  /** Where the flows file is on disk: the repository's folder, then the file's path in it. */
  get pathOnDisk(): string | null {
    const project = this.stores.project.project;
    if (!project) return null;
    const separator = project.directory.includes('\\') ? '\\' : '/';
    return `${project.directory}${separator}${project.flowsFile}`;
  }

  copyPath(): void {
    const path = this.pathOnDisk;
    if (path) void this.clipboard.copy(path).catch(() => undefined);
  }

  private cardOf(flow: Flow, isFirst: boolean): FlowCard {
    const shape = new FlowShape(flow);
    return {
      id: flow.id,
      name: flow.name,
      isDefault: flow.default,
      summary: `${shape.fullSummary} · ${this.onTheBoard(flow)}`,
      description: flow.description,
      takes: {
        words: `Takes ${shape.takes}`,
        icon: flow.input === 'issue' ? 'issue' : 'message',
      },
      runsWith: flow.model === null ? null : `Runs with ${this.stores.models.nameOf(flow.model)}`,
      timeline: timelineOfFlow(flow),
      explainsShapes: isFirst,
      returns: this.returnsOf(shape),
      key: `flows.${flow.id}`,
      steps: this.rowsOf(shape),
    };
  }

  /** How much unfinished work follows a flow: `2 on the board now`. */
  private onTheBoard(flow: Flow): string {
    const open = this.stores.works.all.filter(
      (work) => work.flow.id === flow.id && work.state !== 'done',
    );
    return `${open.length === 0 ? 'none' : open.length} on the board now`;
  }

  /** Where changes go back, summed up in a line. */
  private returnsOf(shape: FlowShape): { lead: string; stages: string } | null {
    const [only, ...others] = shape.returnStages;
    if (only === undefined) return null;
    if (others.length === 0)
      return { lead: 'Changes requested at any gate go back to ', stages: only };
    const last = others.at(-1);
    const stages = `${[only, ...others.slice(0, -1)].join(', ')} or ${last}`;
    return { lead: 'By the gate they are requested at, changes go back to ', stages };
  }

  private rowsOf(shape: FlowShape): StepRow[] {
    return shape.steps.map(({ stage, step }) => ({
      key: `${stage.id}:${step.id}`,
      stage:
        stage.steps[0] === step
          ? { name: stage.name, number: shape.stageNumber(stage.name), steps: stage.steps.length }
          : null,
      doer: step.by,
      who: doerName(step.by),
      name: step.name,
      guidance: step.guidance.trim(),
      goesBack: this.goesBack(shape, step),
    }));
  }

  private goesBack(shape: FlowShape, step: Step): GoesBack {
    if (step.by === 'agent') return { kind: 'no-gate' };
    const stage = shape.returnStageOf(step);
    return stage ? { kind: 'to', stage: stage.name } : { kind: 'cannot' };
  }
}
