import type { Work } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { Clipboard } from '../../services/browser/clipboard';
import type { AttentionStore } from '../attention/attention-store';
import type { LinkStore } from '../link/link-store';
import { type ModelNames, ModelReading } from '../models/model-reading';
import type { Hold, RepositoriesStore } from '../repositories/repositories-store';
import type { RouterStore } from '../router/router-store';
import { ComposerStore } from '../session/composer-store';
import { SessionStore } from '../session/session-store';
import type { RoomStore } from '../shell/room-store';
import type { TimeStore } from '../time/time-store';
import type { Timeline } from '../timeline/timeline';
import { WorkTimeline } from '../timeline/work-timeline';
import type { BandsStore } from '../works/bands-store';
import { WorkReading } from '../works/work-reading';
import type { WorksStore } from '../works/works-store';
import { AttachmentsStore } from './attachments-store';
import { DetailsReading } from './details-reading';
import { DiscardStore } from './discard-store';
import { GateStore } from './gate-store';
import { HeaderReading } from './header-reading';
import { PastStore } from './past-store';
import { Rail } from './rail';
import { SidePaneStore } from './side-pane-store';
import { WorkLink } from './work-link';

export type WorkApi = Pick<
  TFlowApi,
  | 'pause'
  | 'resume'
  | 'retry'
  | 'removeWork'
  | 'approve'
  | 'requestChanges'
  | 'session'
  | 'takeBack'
  | 'sendNow'
  | 'say'
  | 'answer'
  | 'upload'
  | 'interrupt'
  | 'handoffs'
  | 'history'
  | 'attachments'
  | 'attach'
  | 'attachmentText'
>;

export interface WorkStores {
  works: Pick<WorksStore, 'find' | 'loaded'>;
  bands: Pick<BandsStore, 'needsYou' | 'inFlight' | 'onHold' | 'doneToday'>;
  link: Pick<LinkStore, 'canAct' | 'whenLinked' | 'hear'>;
  router: Pick<RouterStore, 'workTab' | 'pickTab' | 'visits' | 'go'>;
  attention: Pick<AttentionStore, 'nextAfter'>;
  time: Pick<TimeStore, 'now'>;
  room: Pick<RoomStore, 'hasOnePane'>;
  models: ModelNames;
  repositories: Pick<RepositoriesStore, 'find' | 'holdOn'>;
}

/**
 * One piece of work, open: the work itself as every part of its view reads it, and the parts
 * that have stores of their own: its session, the composer, the decision at a gate, its past,
 * its files, its side pane, and discarding it.
 */
export class WorkStore {
  readonly session: SessionStore;
  readonly composer: ComposerStore;
  readonly gate: GateStore;
  readonly past: PastStore;
  readonly files: AttachmentsStore;
  readonly discard: DiscardStore;
  readonly pane: SidePaneStore;
  readonly rail: Rail;
  private readonly link: WorkLink;

  constructor(
    readonly id: string,
    private readonly api: WorkApi,
    private readonly clipboard: Pick<Clipboard, 'copy'>,
    private readonly stores: WorkStores,
  ) {
    const read = () => this.reading;
    const stay = () => this.pane.pickTab('handoff');
    this.link = new WorkLink(stores.link, () => this.hold);
    this.session = new SessionStore(id, api, this.link, read);
    this.composer = new ComposerStore(id, api, this.link, read);
    this.gate = new GateStore(id, api, this.link, stores.attention, read, stay);
    this.past = new PastStore(id, api, this.link, read);
    this.files = new AttachmentsStore(id, api, this.link, read);
    this.discard = new DiscardStore(id, api, stores.router);
    this.pane = new SidePaneStore(stores.router, stores.room, this, read);
    this.rail = new Rail(stores.bands, id);
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    for (const part of this.parts) part.mount();
  }

  dispose(): void {
    for (const part of this.parts) part.dispose();
  }

  /** The parts that do work for as long as the work is open. */
  private get parts(): { mount(): void; dispose(): void }[] {
    return [this.session, this.past, this.files, this.pane];
  }

  // The work

  get work(): Work | null {
    return this.stores.works.find(this.id);
  }

  get reading(): WorkReading | null {
    return this.work ? new WorkReading(this.work, this.stores.time.now, this.hold) : null;
  }

  /** True once it is known that the address names no work: it never existed, or was removed. */
  get isMissing(): boolean {
    return this.stores.works.loaded && this.work === null;
  }

  /** What keeps anything from being done to the work. `null`: nothing does. */
  get hold(): Hold | null {
    return this.work ? this.stores.repositories.holdOn(this.work.repository) : null;
  }

  get canAct(): boolean {
    return this.link.canAct;
  }

  /** Work can be taken off the board though its repository is gone: that much needs nothing there. */
  get canDiscard(): boolean {
    return this.stores.link.canAct && this.hold?.why !== 'not-trusted';
  }

  get header(): HeaderReading | null {
    return this.reading ? new HeaderReading(this.reading) : null;
  }

  get timeline(): Timeline | null {
    return this.reading ? new WorkTimeline(this.reading, this.session.anchorOf).build() : null;
  }

  get details(): DetailsReading | null {
    if (!this.reading) return null;
    const model = new ModelReading(this.reading.work, this.stores.models);
    const repository = this.stores.repositories.find(this.reading.work.repository);
    return new DetailsReading(this.reading, model, repository);
  }

  // What is done to the work from its own page

  retry(): void {
    void this.api.retry(this.id).catch(() => undefined);
  }

  /** Answers the agent's open question with one of the answers it offered. */
  async answer(option: string): Promise<void> {
    try {
      await this.api.answer(this.id, { option });
    } catch {
      // The question was answered already, or the server is out of reach: the session shows it.
    }
  }

  copy(text: string): void {
    void this.clipboard.copy(text).catch(() => undefined);
  }
}
