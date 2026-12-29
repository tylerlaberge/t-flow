import type { AddWork, Flow, FlowInput, Upload } from '@t-flow/contract';
import { makeAutoObservable, reaction } from 'mobx';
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
import { LinkLookupStore } from './link-lookup-store';
import { LinkedRepositoryStore } from './linked-repository-store';
import { ModelChoiceStore } from './model-choice-store';
import { RepositoryChoiceStore } from './repository-choice-store';

interface AddWorkStores {
  repositories: Pick<RepositoriesStore, 'known' | 'ready' | 'labelOf' | 'find' | 'naming'>;
  here: Pick<HereStore, 'repository'>;
  flows: Pick<FlowsStore, 'flows' | 'for' | 'followedIn'>;
  project: Pick<ProjectStore, 'project'>;
  link: Pick<LinkStore, 'canAct'>;
  models: Pick<ModelsStore, 'all' | 'default' | 'nameOf' | 'refresh'>;
}

/**
 * The Add work form: which repository the work is for, which flow it follows, what that flow takes,
 * what goes with it, and the branch it will get. The flow decides what is asked for: a link, or the work in
 * words. Nothing is added until Start work.
 */
export class AddWorkStore {
  isOpen = false;
  /** The repository the work goes to. */
  readonly repositoryChoice: RepositoryChoiceStore;
  /** The link the work would start from, for a flow that takes one. Kept while another flow is picked. */
  readonly lookup: LinkLookupStore;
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
  private stops: (() => void)[] = [];

  constructor(
    private readonly api: Pick<TFlowApi, 'link' | 'addWork' | 'upload' | 'project'>,
    clock: Pick<Clock, 'after'>,
    private readonly stores: AddWorkStores,
  ) {
    this.lookup = new LinkLookupStore(api, clock, () => this.repositoryChoice.naming);
    const linked = new LinkedRepositoryStore(stores, this.lookup, () => this.flowOfLink);
    this.repositoryChoice = new RepositoryChoiceStore(api, stores, linked);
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
    if (known?.length === 0) return 'Add a repository first';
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
    this.stops = [
      reaction(() => this.repositoryChoice.repository?.id, this.goElsewhere),
      reaction(() => this.standings, this.lookup.again),
    ];
  }

  close(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
    this.lookup.stop();
    this.isOpen = false;
  }

  // Where it goes

  pickRepository(id: string): void {
    this.repositoryChoice.pick(id);
  }

  /** What the server finds the repository of a link by: which there are, and which of them can be read. */
  private get standings(): string {
    const { known } = this.stores.repositories;
    return (known ?? []).map(({ id, standing }) => `${id}:${standing}`).join(' ');
  }

  /** The work goes to another repository now, whose branches and whose default model are others. */
  private goElsewhere(): void {
    this.lookup.again();
    void this.repositoryChoice.readBranch();
    void this.stores.models.refresh(this.repositoryChoice.naming);
  }

  // What the flow takes

  /** What the chosen flow is given: the form asks for this, and for nothing else. */
  get input(): FlowInput {
    return this.flowChoice.flow?.input ?? 'description';
  }

  /**
   * The flow that a link is given to: the one that was picked, or else the one followed where the app was
   * opened. Which repository the link is of then changes nothing about it.
   */
  private get flowOfLink(): Flow | null {
    const here = this.stores.here.repository?.name ?? null;
    return this.flowChoice.pickedAnywhere ?? this.stores.flows.followedIn(here);
  }

  writeLink(text: string): void {
    this.flowChoice.keep();
    this.lookup.write(text);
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

  /** The branch the box shows: the human's, or else the one the server would name for the link. */
  get branch(): string {
    if (this.branchTyped !== '') return this.branchTyped;
    return this.input === 'link' ? (this.lookup.branch ?? '') : '';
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
   * start at all, for want of a repository or of a flow.
   */
  get whenItStarts(): string {
    const agents = this.stores.project.project?.agents;
    if (!agents || this.repositoryChoice.repository === null || this.lacksFlow !== null) return '';
    const running = `${agents.running} of ${agents.limit} agents are running.`;
    if (agents.running < agents.limit) return `${running} This starts now.`;
    return `${running} This starts as #${agents.queued + 1} in the queue, when one is free.`;
  }

  /**
   * Start work is off until there is a repository to start it in, a flow that it follows, and something
   * to start: a link that will do, or words.
   */
  get canStart(): boolean {
    if (this.isStarting || !this.stores.link.canAct) return false;
    if (this.repositoryChoice.repository === null || this.flowChoice.flow === null) return false;
    if (this.input === 'description') return this.description.trim() !== '';
    return this.lookup.found !== null && this.lookup.problem === null;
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
      ...(this.input === 'link'
        ? { link: this.lookup.typed.trim() }
        : { description: this.description.trim() }),
      ...(note === '' ? {} : { note }),
      ...(this.flowChoice.flow ? { flow: this.flowChoice.flow.id } : {}),
      ...(this.modelChoice.picked === '' ? {} : { model: this.modelChoice.picked }),
      // The server names the branch unless the human did.
      ...(branch === '' || branch === this.lookup.branch ? {} : { branch }),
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
