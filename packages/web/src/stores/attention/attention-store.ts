import { makeAutoObservable } from 'mobx';
import type { Notifier } from '../../services/browser/notifier';
import type { RouterStore } from '../router/router-store';
import type { BandsStore } from '../works/bands-store';
import { WaitingItem } from './waiting-item';

/**
 * What waits on the human: gates, questions, failures and interrupted commands, oldest first.
 * The pill in the top bar counts it and opens its list, and the N key walks it.
 */
export class AttentionStore {
  listIsOpen = false;
  /** True while the browser has not been told yet whether it may notify. */
  mayAskToNotify: boolean;

  constructor(
    private readonly bands: Pick<BandsStore, 'needsYou'>,
    private readonly router: Pick<RouterStore, 'go' | 'workId'>,
    private readonly notifier: Pick<Notifier, 'undecided' | 'ask'>,
  ) {
    this.mayAskToNotify = notifier.undecided;
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** Everything waiting, the longest wait first. */
  get items(): WaitingItem[] {
    return this.bands.needsYou.map((reading) => new WaitingItem(reading));
  }

  get count(): number {
    return this.items.length;
  }

  get isClear(): boolean {
    return this.count === 0;
  }

  /** The words of the pill after its count: `need you`, or `needs you` for one. */
  get pillWords(): string {
    if (this.isClear) return 'All clear';
    return this.count === 1 ? 'needs you' : 'need you';
  }

  get oldest(): WaitingItem | null {
    return this.items[0] ?? null;
  }

  /**
   * The thing to turn to next. From a piece of work that waits, the one after it in the list,
   * coming round to the first. From anywhere else, the one that has waited longest.
   */
  nextAfter(workId: string | null): WaitingItem | null {
    const items = this.items;
    const at = items.findIndex((item) => item.id === workId);
    const next = at === -1 ? items[0] : items[(at + 1) % items.length];
    return next && next.id !== workId ? next : null;
  }

  toggleList(): void {
    this.listIsOpen = !this.isClear && !this.listIsOpen;
  }

  closeList(): void {
    this.listIsOpen = false;
  }

  /** Opens the next thing waiting, if anything waits. */
  openNext(): void {
    const next = this.nextAfter(this.router.workId);
    if (next) this.open(next);
  }

  open(item: WaitingItem): void {
    this.closeList();
    this.router.go(item.href);
  }

  /** Asks the browser to allow notifications, which it does only after a click. */
  async allowNotifications(): Promise<void> {
    await this.notifier.ask();
    this.settleNotifying();
  }

  private settleNotifying(): void {
    this.mayAskToNotify = this.notifier.undecided;
  }
}
