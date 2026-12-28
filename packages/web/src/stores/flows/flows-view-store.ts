import type { Flow } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { Clipboard } from '../../services/browser/clipboard';
import type { ModelsStore } from '../models/models-store';
import type { ProjectStore } from '../project/project-store';
import type { WorksStore } from '../works/works-store';
import { FlowDrawing } from './flow-drawing';
import type { FlowsStore } from './flows-store';

/** One configured flow, drawn and tabled, with its place in the repository. */
export interface FlowCard {
  id: string;
  drawing: FlowDrawing;
  isDefault: boolean;
  /** `2 on the board now` */
  onTheBoard: string;
  /** True for the first flow, which explains the two shapes once for all of them. */
  explainsShapes: boolean;
  /** Where the flow is in the flows file: `flows.github-issue`. */
  key: string;
}

interface FlowsViewStores {
  flows: Pick<FlowsStore, 'flows' | 'all' | 'isEmpty'>;
  works: Pick<WorksStore, 'all'>;
  project: Pick<ProjectStore, 'project'>;
  models: Pick<ModelsStore, 'nameOf'>;
}

/** The Flows view: what the flows file configures. A flow is changed in the file, and added here. */
export class FlowsViewStore {
  constructor(
    private readonly clipboard: Pick<Clipboard, 'copy'>,
    private readonly stores: FlowsViewStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** True once it is known that the repository has no flows. */
  get isEmpty(): boolean {
    return this.stores.flows.isEmpty;
  }

  /** The flows file, by its path in the repository. */
  get file(): string {
    return this.stores.flows.flows?.file ?? '';
  }

  /** `3 flows` */
  get count(): string {
    const count = this.stores.flows.all.length;
    return `${count === 0 ? 'no' : count} ${count === 1 ? 'flow' : 'flows'}`;
  }

  /** What is wrong with the file on disk, when it is not valid. */
  get problem(): { title: string; message: string; issues: string[]; until: string } | null {
    const problem = this.stores.flows.flows?.problem;
    if (!problem) return null;
    return {
      title: `${this.file} is not valid`,
      message: problem.message,
      issues: problem.issues,
      until: this.isEmpty
        ? 'There are no flows until it is fixed.'
        : 'T-Flow keeps using the flows below until it is fixed.',
    };
  }

  get cards(): FlowCard[] {
    return this.stores.flows.all.map((flow, place) => ({
      id: flow.id,
      drawing: new FlowDrawing(flow, this.stores.models),
      isDefault: flow.default,
      onTheBoard: this.onTheBoard(flow),
      explainsShapes: place === 0,
      key: `flows.${flow.id}`,
    }));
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

  /** How much unfinished work follows a flow: `2 on the board now`. */
  private onTheBoard(flow: Flow): string {
    const open = this.stores.works.all.filter(
      (work) => work.flow.id === flow.id && work.state !== 'done',
    );
    return `${open.length === 0 ? 'none' : open.length} on the board now`;
  }
}
