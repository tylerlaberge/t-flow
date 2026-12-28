import type { AddWork, FlowInput, Upload } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { Clock } from '../../services/time/clock';
import { fileSize } from '../files/file-size';
import type { FlowsStore } from '../flows/flows-store';
import type { LinkStore } from '../link/link-store';
import type { ModelsStore } from '../models/models-store';
import type { ProjectStore } from '../project/project-store';
import { FlowChoiceStore } from './flow-choice-store';
import { IssueLookupStore } from './issue-lookup-store';
import { ModelChoiceStore } from './model-choice-store';

interface AddWorkStores {
  flows: Pick<FlowsStore, 'all' | 'defaultFlow' | 'isEmpty'>;
  project: Pick<ProjectStore, 'project'>;
  link: Pick<LinkStore, 'canAct'>;
  models: Pick<ModelsStore, 'all' | 'default' | 'nameOf' | 'refresh'>;
}

/**
 * The Add work form: which flow the work follows, what that flow takes, what goes with it, and
 * the branch it will get. The flow decides what is asked for: a GitHub issue, or the work in
 * words. Nothing is added until Start work.
 */
export class AddWorkStore {
  isOpen = false;
  /** The issue the work would come from, for a flow that takes one. Kept while another flow is picked. */
  readonly lookup: IssueLookupStore;
  /** The work in words, for a flow that takes a description. Kept while another flow is picked. */
  description = '';
  note = '';
  /** The flow the work will follow. */
  readonly flowChoice: FlowChoiceStore;
  /** The model its agent will run with. */
  readonly modelChoice: ModelChoiceStore;
  files: Upload[] = [];
  /** The branch as the human named it. Empty: the server names it. */
  branchTyped = '';
  isStarting = false;
  /** Why the work could not be added, in the server's words. */
  refusal: string | null = null;

  constructor(
    private readonly api: Pick<TFlowApi, 'issue' | 'addWork' | 'upload'>,
    clock: Pick<Clock, 'after'>,
    private readonly stores: AddWorkStores,
  ) {
    this.lookup = new IssueLookupStore(api, clock);
    this.flowChoice = new FlowChoiceStore(stores.flows);
    this.modelChoice = new ModelChoiceStore(stores.models, this.flowChoice);
    makeAutoObservable(this, {}, { autoBind: true });
  }

  // Opening and shutting

  /** Work follows a flow, so in a repository with none there is nothing to add it to. */
  get canOpen(): boolean {
    return this.stores.link.canAct && !this.stores.flows.isEmpty;
  }

  /** What has to come first, while the form cannot be opened for want of it. */
  get comesFirst(): string | null {
    return this.stores.flows.isEmpty ? 'Add a flow first' : null;
  }

  open(): void {
    if (this.isOpen || !this.canOpen) return;
    this.reset();
    this.isOpen = true;
    void this.stores.models.refresh();
  }

  close(): void {
    this.lookup.stop();
    this.isOpen = false;
  }

  // What the flow takes

  /** What the chosen flow is given: the form asks for this, and for nothing else. */
  get input(): FlowInput {
    return this.flowChoice.flow?.input ?? 'description';
  }

  writeDescription(text: string): void {
    this.description = text;
  }

  writeNote(text: string): void {
    this.note = text;
  }

  // What goes with it

  async attach(files: File[]): Promise<void> {
    for (const file of files) {
      try {
        this.keep(await this.api.upload(file));
      } catch (error) {
        this.refused(error);
      }
    }
  }

  takeOff(upload: Upload): void {
    this.files = this.files.filter((file) => file.id !== upload.id);
  }

  sizeOf(upload: Upload): string {
    return fileSize(upload.size);
  }

  // The branch

  /** The branch the box shows: the human's, or else the one the server would give an issue. */
  get branch(): string {
    if (this.branchTyped !== '') return this.branchTyped;
    return this.input === 'issue' ? (this.lookup.preview?.branch ?? '') : '';
  }

  /** The branch new work starts from. */
  get baseBranch(): string | null {
    return this.stores.project.project?.baseBranch ?? null;
  }

  writeBranch(text: string): void {
    this.branchTyped = text;
  }

  // When it starts

  /** `4 of 4 agents are running. This starts as #2 in the queue, when one is free.` */
  get whenItStarts(): string {
    const agents = this.stores.project.project?.agents;
    if (!agents) return '';
    const running = `${agents.running} of ${agents.limit} agents are running.`;
    if (agents.running < agents.limit) return `${running} This starts now.`;
    return `${running} This starts as #${agents.queued + 1} in the queue, when one is free.`;
  }

  /** Start work is off until there is something to start: an issue that was read, or words. */
  get canStart(): boolean {
    if (this.isStarting || !this.stores.link.canAct) return false;
    return this.input === 'issue' ? this.lookup.preview !== null : this.description.trim() !== '';
  }

  async start(): Promise<void> {
    if (!this.canStart) return;
    this.starting(true);
    try {
      await this.api.addWork(this.request);
      this.close();
    } catch (error) {
      this.refused(error);
    } finally {
      this.starting(false);
    }
  }

  private get request(): AddWork {
    const note = this.note.trim();
    const branch = this.branchTyped.trim();
    return {
      ...(this.input === 'issue'
        ? { issue: this.lookup.preview?.number ?? this.lookup.typed.trim() }
        : { description: this.description.trim() }),
      ...(note === '' ? {} : { note }),
      ...(this.flowChoice.flow ? { flow: this.flowChoice.flow.id } : {}),
      ...(this.modelChoice.picked === '' ? {} : { model: this.modelChoice.picked }),
      // The server names the branch unless the human did.
      ...(branch === '' || branch === this.lookup.preview?.branch ? {} : { branch }),
      ...(this.files.length === 0 ? {} : { attachments: this.files.map((file) => file.id) }),
    };
  }

  private keep(upload: Upload): void {
    this.files = [...this.files, upload];
  }

  private starting(isStarting: boolean): void {
    this.isStarting = isStarting;
    if (isStarting) this.refusal = null;
  }

  private refused(error: unknown): void {
    this.refusal = error instanceof ApiRefusal ? error.message : 'The server could not be reached.';
  }

  private reset(): void {
    this.lookup.clear();
    this.description = '';
    this.note = '';
    this.flowChoice.clear();
    this.modelChoice.clear();
    this.files = [];
    this.branchTyped = '';
    this.refusal = null;
  }
}
