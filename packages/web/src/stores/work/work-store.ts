import type { Work } from '@t-flow/contract';
import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { Clipboard } from '../../services/browser/clipboard';
import type { AttentionStore } from '../attention/attention-store';
import type { LinkStore } from '../link/link-store';
import { type ModelNames, ModelReading } from '../models/model-reading';
import type { RouterStore } from '../router/router-store';
import { ComposerStore } from '../session/composer-store';
import { SessionStore } from '../session/session-store';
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
  bands: Pick<BandsStore, 'needsYou' | 'inFlight' | 'doneToday'>;
  link: Pick<LinkStore, 'canAct' | 'whenLinked' | 'hear'>;
  router: Pick<RouterStore, 'workTab' | 'pickTab' | 'go'>;
  attention: Pick<AttentionStore, 'nextAfter'>;
  time: Pick<TimeStore, 'now'>;
  models: ModelNames;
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

  constructor(
    readonly id: string,
    private readonly api: WorkApi,
    private readonly clipboard: Pick<Clipboard, 'copy'>,
    private readonly stores: WorkStores,
  ) {
    const read = () => this.reading;
    const stay = () => this.pane.pickTab('handoff');
    this.session = new SessionStore(id, api, stores.link, read);
    this.composer = new ComposerStore(id, api, stores.link, read);
    this.gate = new GateStore(id, api, stores.link, stores.attention, read, stay);
    this.past = new PastStore(id, api, stores.link, read);
    this.files = new AttachmentsStore(id, api, stores.link, read);
    this.discard = new DiscardStore(id, api, stores.router);
    this.pane = new SidePaneStore(stores.router, this, read);
    this.rail = new Rail(stores.bands, id);
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    for (const part of this.parts) part.mount();
  }

  dispose(): void {
    for (const part of this.parts) part.dispose();
  }

  /** The parts that read from the server for as long as the work is open. */
  private get parts(): { mount(): void; dispose(): void }[] {
    return [this.session, this.past, this.files];
  }

  // The work

  get work(): Work | null {
    return this.stores.works.find(this.id);
  }

  get reading(): WorkReading | null {
    return this.work ? new WorkReading(this.work, this.stores.time.now) : null;
  }

  /** True once it is known that the address names no work: it never existed, or was removed. */
  get isMissing(): boolean {
    return this.stores.works.loaded && this.work === null;
  }

  get canAct(): boolean {
    return this.stores.link.canAct;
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
    return new DetailsReading(this.reading, model);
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
