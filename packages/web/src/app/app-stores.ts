import { makeAutoObservable, reaction } from 'mobx';
import { AddFlowStore } from '../stores/add-flow/add-flow-store';
import { AddRepositoryStore } from '../stores/add-repository/add-repository-store';
import { AddWorkStore } from '../stores/add-work/add-work-store';
import { AttentionStore } from '../stores/attention/attention-store';
import { AwayNoticesStore } from '../stores/attention/away-notices-store';
import { TabSignalsStore } from '../stores/attention/tab-signals-store';
import { BoardStore } from '../stores/board/board-store';
import { FirstRunStore } from '../stores/board/first-run-store';
import { ErrorsStore } from '../stores/errors/errors-store';
import { FlowsStore } from '../stores/flows/flows-store';
import { FlowsViewStore } from '../stores/flows/flows-view-store';
import { LinkStore } from '../stores/link/link-store';
import { ModelsStore } from '../stores/models/models-store';
import { ProjectStore } from '../stores/project/project-store';
import { HereStore } from '../stores/repositories/here-store';
import { RepositoriesStore } from '../stores/repositories/repositories-store';
import { RouterStore } from '../stores/router/router-store';
import { AllAgentsStore } from '../stores/shell/all-agents-store';
import { RoomStore } from '../stores/shell/room-store';
import { ShellStore } from '../stores/shell/shell-store';
import { ShortcutsStore } from '../stores/shell/shortcuts-store';
import { TimeStore } from '../stores/time/time-store';
import { TrustStore } from '../stores/trust/trust-store';
import { WorkStore } from '../stores/work/work-store';
import { BandsStore } from '../stores/works/bands-store';
import { WorksStore } from '../stores/works/works-store';
import type { AppServices } from './app-services';

/**
 * The stores of the app, wired to the services and to each other. Those that are true of the
 * whole app live as long as it does. The store of the open piece of work is made when the
 * address names one, and let go when it names another.
 */
export class AppStores {
  readonly time: TimeStore;
  readonly room: RoomStore;
  readonly link: LinkStore;
  readonly router: RouterStore;
  readonly repositories: RepositoriesStore;
  readonly here: HereStore;
  readonly project: ProjectStore;
  readonly trust: TrustStore;
  readonly works: WorksStore;
  readonly errors: ErrorsStore;
  readonly flows: FlowsStore;
  readonly models: ModelsStore;
  readonly bands: BandsStore;
  readonly attention: AttentionStore;
  readonly shell: ShellStore;
  readonly allAgents: AllAgentsStore;
  readonly board: BoardStore;
  readonly firstRun: FirstRunStore;
  readonly flowsView: FlowsViewStore;
  readonly addWork: AddWorkStore;
  readonly addRepository: AddRepositoryStore;
  readonly addFlow: AddFlowStore;
  /** The piece of work the address names, while it names one. */
  openWork: WorkStore | null = null;

  private readonly tabSignals: TabSignalsStore;
  private readonly awayNotices: AwayNoticesStore;
  private readonly shortcuts: ShortcutsStore;
  private stopFollowingAddress: (() => void) | null = null;

  constructor(private readonly services: AppServices) {
    const { api, clock, tab, notifier, memory, keyboard, clipboard } = services;
    this.time = new TimeStore(clock);
    this.room = new RoomStore(services.window);
    this.link = new LinkStore(services, this.time);
    this.repositories = new RepositoriesStore(api, this.link);
    // Before the router, which then reads an address that says only which view it is.
    this.here = new HereStore(services.address, memory, this.repositories);
    this.router = new RouterStore(services.address);
    this.project = new ProjectStore(api, this);
    this.trust = new TrustStore(api, this);
    this.works = new WorksStore(api, this.link);
    this.errors = new ErrorsStore(api, memory, clipboard, this);
    this.flows = new FlowsStore(api, this.link);
    this.models = new ModelsStore(api, this.link, this.here);
    this.bands = new BandsStore(this.works, this.time, this.repositories);
    this.attention = new AttentionStore(this.bands, this.router, notifier);
    this.shell = new ShellStore(memory, this);
    this.allAgents = new AllAgentsStore(api, this);
    this.board = new BoardStore(api, this);
    this.firstRun = new FirstRunStore(this);
    this.flowsView = new FlowsViewStore(clipboard, this);
    this.addWork = new AddWorkStore(api, clock, this);
    this.addRepository = new AddRepositoryStore(api, this);
    this.addFlow = new AddFlowStore(api, this);
    this.tabSignals = new TabSignalsStore(tab, this.attention, this.works, this.router);
    this.awayNotices = new AwayNoticesStore(notifier, tab, this.works, this.router);
    this.shortcuts = new ShortcutsStore(keyboard, clock, {
      trust: this.trust,
      shell: this.shell,
      errors: this.errors,
      router: this.router,
      attention: this.attention,
      addWork: this.addWork,
      addRepository: this.addRepository,
      addFlow: this.addFlow,
      board: this.board,
      openWork: () => this.openWork,
    });
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    for (const store of this.lasting) store.mount();
    this.stopFollowingAddress = reaction(() => this.router.workId, this.open, {
      fireImmediately: true,
    });
    // Last, so that every store hears the link being made.
    this.link.mount();
  }

  dispose(): void {
    this.stopFollowingAddress?.();
    this.open(null);
    this.link.dispose();
    for (const store of this.lasting) store.dispose();
  }

  /** The stores that do work for as long as the app is open. */
  private get lasting(): { mount(): void; dispose(): void }[] {
    return [
      this.time,
      this.room,
      this.router,
      // Whoever asks about a repository has to know them first.
      this.repositories,
      this.here,
      this.project,
      this.works,
      this.errors,
      this.flows,
      this.models,
      this.tabSignals,
      this.awayNotices,
      this.shortcuts,
    ];
  }

  private open = (workId: string | null): void => {
    this.openWork?.dispose();
    this.openWork = workId === null ? null : this.makeWork(workId);
    this.openWork?.mount();
  };

  private makeWork(id: string): WorkStore {
    return new WorkStore(id, this.services.api, this.services.clipboard, this);
  }
}
