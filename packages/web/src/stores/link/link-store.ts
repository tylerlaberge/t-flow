import type { ServerEvent } from '@t-flow/contract';
import { makeAutoObservable, runInAction } from 'mobx';
import { ApiRefusal } from '../../services/api/api-refusal';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { AddressBar } from '../../services/browser/address-bar';
import type { BrowserTab } from '../../services/browser/browser-tab';
import type { EventStream } from '../../services/events/event-stream';
import type { Clock } from '../../services/time/clock';
import { timeOfDayExactly } from '../time/spans';
import type { TimeStore } from '../time/time-store';

/** `no-key`: the server is there, and does not answer this browser, which was never given its key. */
export type LinkStatus = 'linking' | 'linked' | 'lost' | 'no-key';

/** How long to wait before each try to link up again. The last one repeats. */
const RETRY_AFTER = [500, 1000, 2000];

interface LinkServices {
  api: Pick<TFlowApi, 'whenNoKey' | 'health'>;
  events: Pick<EventStream, 'open' | 'close'>;
  clock: Pick<Clock, 'now' | 'after'>;
  address: Pick<AddressBar, 'host'>;
  tab: Pick<BrowserTab, 'markStale'>;
}

/**
 * The link to the server: the one stream every store hears its changes on. When the stream
 * drops, the link is lost and tried again by itself. Each time it is made, everything is
 * loaded afresh, since the server may be a new one.
 */
export class LinkStore {
  status: LinkStatus = 'linking';
  /** When the server was last heard from. */
  lastHeardAt: number | null = null;
  /** How many times linking up was tried since the link was lost. */
  tries = 0;
  /** When the next try will be made. */
  nextTryAt: number | null = null;

  private readonly whenLinkedRuns = new Set<() => void>();
  private readonly hearers = new Set<(event: ServerEvent) => void>();
  private cancelRetry: (() => void) | null = null;

  constructor(
    private readonly services: LinkServices,
    private readonly time: Pick<TimeStore, 'now'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.services.api.whenNoKey(this.hasNoKeyToShow);
    this.open();
  }

  dispose(): void {
    this.cancelRetry?.();
    this.services.events.close();
  }

  // What the frame says

  get isLost(): boolean {
    return this.status === 'lost';
  }

  /** True for a browser that was not given the key: there is nothing it may see. */
  get hasNoKey(): boolean {
    return this.status === 'no-key';
  }

  /** False while the server does not answer: nothing the human does could be carried out. */
  get canAct(): boolean {
    return this.status === 'linking' || this.status === 'linked';
  }

  get host(): string {
    return this.services.address.host;
  }

  /** The word in the status bar: LINKED, LINK LOST, NO KEY, or LINKING before the first answer. */
  get word(): string {
    switch (this.status) {
      case 'linked':
        return 'LINKED';
      case 'lost':
        return 'LINK LOST';
      case 'no-key':
        return 'NO KEY';
      case 'linking':
        return 'LINKING';
      default:
        return this.status satisfies never;
    }
  }

  /** The time of the last word from the server: `14:02:31`. */
  get lastHeard(): string | null {
    return this.lastHeardAt === null ? null : timeOfDayExactly(this.lastHeardAt);
  }

  /** `retry 7 in 4s`, while a try is being waited for. */
  get retryLine(): string | null {
    if (this.nextTryAt === null) return null;
    const seconds = Math.max(0, Math.ceil((this.nextTryAt - this.time.now) / 1000));
    return `retry ${this.tries + 1} in ${seconds}s`;
  }

  // What the other stores ask of it

  /** Runs each time the link is made: at the start, and again after every loss. */
  whenLinked(run: () => void): () => void {
    this.whenLinkedRuns.add(run);
    if (this.status === 'linked') run();
    return () => this.whenLinkedRuns.delete(run);
  }

  /** Hears every event of the stream. */
  hear(hearer: (event: ServerEvent) => void): () => void {
    this.hearers.add(hearer);
    return () => this.hearers.delete(hearer);
  }

  /** Tries to link up at once, without waiting for the next try. */
  retryNow(): void {
    if (!this.isLost) return;
    this.cancelRetry?.();
    this.tryAgain();
  }

  private open(): void {
    this.services.events.open({
      opened: this.linked,
      heard: this.heard,
      dropped: this.dropped,
    });
  }

  private linked = (): void => {
    this.status = 'linked';
    this.cancelRetry?.();
    this.cancelRetry = null;
    this.tries = 0;
    this.nextTryAt = null;
    this.lastHeardAt = this.services.clock.now();
    this.services.tab.markStale(false);
    for (const run of this.whenLinkedRuns) run();
  };

  private heard = (event: ServerEvent): void => {
    // An event is proof of the link, should the stream never have said that it opened.
    if (this.status !== 'linked') this.linked();
    this.lastHeardAt = this.services.clock.now();
    for (const hearer of this.hearers) hearer(event);
  };

  private dropped = (): void => {
    // A page that was never linked may have no key: it is not called lost before that is known.
    if (this.status === 'linked') this.status = 'lost';
    this.services.tab.markStale(true);
    this.tryLater();
    void this.askWhy();
  };

  /** A stream that drops does not say why. The API does, when the server is there to answer. */
  private async askWhy(): Promise<void> {
    try {
      await this.services.api.health();
    } catch (error) {
      if (error instanceof ApiRefusal && error.code === 'no_key') return;
    }
    runInAction(() => {
      if (this.status !== 'linked') this.status = 'lost';
    });
  }

  /** Any request may be the one that is refused. The link is tried again: the key may yet come. */
  private hasNoKeyToShow = (): void => {
    this.services.events.close();
    this.status = 'no-key';
    if (this.cancelRetry === null) this.tryLater();
  };

  private tryLater(): void {
    const wait = RETRY_AFTER[Math.min(this.tries, RETRY_AFTER.length - 1)] ?? 2000;
    this.nextTryAt = this.services.clock.now() + wait;
    this.cancelRetry = this.services.clock.after(wait, this.tryAgain);
  }

  private tryAgain = (): void => {
    this.cancelRetry = null;
    this.tries += 1;
    this.nextTryAt = null;
    this.open();
  };
}
