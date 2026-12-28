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
import type { HereStore } from '../repositories/here-store';
import type { RepositoriesStore } from '../repositories/repositories-store';
import { FlowChoiceStore } from './flow-choice-store';
import { IssueLookupStore } from './issue-lookup-store';
import { ModelChoiceStore } from './model-choice-store';
import { RepositoryChoiceStore } from './repository-choice-store';

interface AddWorkStores {
  repositories: Pick<
    RepositoriesStore,
    'known' | 'ready' | 'areSeveral' | 'labelOf' | 'find' | 'naming'
  >;
  here: Pick<HereStore, 'repository'>;
  flows: Pick<FlowsStore, 'flows' | 'for' | 'followedIn'>;
  project: Pick<ProjectStore, 'project'>;
  link: Pick<LinkStore, 'canAct'>;
  models: Pick<ModelsStore, 'all' | 'default' | 'nameOf' | 'refresh'>;
}

/**
 * The Add work form: which repository the work is for, which flow it follows, what that flow takes,
 * what goes with it, and the branch it will get. The flow decides what is asked for: a GitHub issue, or the work in
 * words. Nothing is added until Start work.
 */
export class AddWorkStore {
  isOpen = false;
  /** The repository the work goes to. */
  readonly repositoryChoice: RepositoryChoiceStore;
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
    private readonly api: Pick<TFlowApi, 'issue' | 'addWork' | 'upload' | 'project'>,
    clock: Pick<Clock, 'after'>,
    private readonly stores: AddWorkStores,
  ) {
    this.repositoryChoice = new RepositoryChoiceStore(api, stores);
    this.lookup = new IssueLookupStore(api, clock, () => this.repositoryChoice.naming);
    this.flowChoice = new FlowChoiceStore(
      stores.flows,
      () => this.repositoryChoice.repository?.name ?? null,
    );
    this.modelChoice = new ModelChoiceStore(stores.models, this.flowChoice);
    makeAutoObservable(this, {}, { autoBind: true });
  }

  // Opening and shutting

  get canOpen(): boolean {
    return this.stores.link.canAct && this.comesFirst === null;
  }

  /**
   * What has to come first, while the form cannot be opened for want of it: work is done in a
   * repository, and follows a flow that is for it.
   */
  get comesFirst(): string | null {
    const { flows, repositories } = this.stores;
    const { known, ready } = repositories;
    if (known?.length === 0) return 'Run t-flow start in a git repository first';
    if (known !== null && ready.length === 0) return 'No repository takes work now';
    if (known === null || flows.flows === null) return null;
    const hasFlow = ready.some(({ name }) => flows.for(name).length > 0);
    return hasFlow ? null : 'Add a flow first';
  }

  /** The repository the form is on that no flow is for: work cannot start there. `null`: there is no such. */
  get lacksFlow(): string | null {
    const { flows } = this.stores;
    const name = this.repositoryChoice.repository?.name ?? null;
    return flows.flows !== null && name !== null && flows.for(name).length === 0 ? name : null;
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

  // Where it goes

  /** Sends the work to another repository, whose issues and whose default model are others. */
  pickRepository(id: string): void {
    this.repositoryChoice.pick(id);
    this.lookup.again();
    void this.stores.models.refresh(this.repositoryChoice.naming);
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
    return this.repositoryChoice.baseBranch;
  }

  writeBranch(text: string): void {
    this.branchTyped = text;
  }

  // When it starts

  /**
   * `4 of 4 agents are running. This starts as #2 in the queue, when one is free.` Nothing while it cannot
   * start at all, for want of a flow.
   */
  get whenItStarts(): string {
    const agents = this.stores.project.project?.agents;
    if (!agents || this.lacksFlow !== null) return '';
    const running = `${agents.running} of ${agents.limit} agents are running.`;
    if (agents.running < agents.limit) return `${running} This starts now.`;
    return `${running} This starts as #${agents.queued + 1} in the queue, when one is free.`;
  }

  /**
   * Start work is off until there is a repository to start it in, a flow that it follows, and something
   * to start: an issue that was read, or words.
   */
  get canStart(): boolean {
    if (this.isStarting || !this.stores.link.canAct) return false;
    if (this.repositoryChoice.repository === null || this.flowChoice.flow === null) return false;
    return this.input === 'issue' ? this.lookup.preview !== null : this.description.trim() !== '';
  }

  async start(): Promise<void> {
    if (!this.canStart) return;
    this.starting(true);
    try {
      await this.api.addWork(this.request, this.repositoryChoice.naming);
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
    this.repositoryChoice.clear();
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
