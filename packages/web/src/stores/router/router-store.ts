import { makeAutoObservable } from 'mobx';
import type { AddressBar } from '../../services/browser/address-bar';
import { addressOf, type Route, routeOf, type WorkTab } from './route';

/** Which view the app shows, read from the browser's address and kept in step with it. */
export class RouterStore {
  route: Route;
  /** How often the app was sent somewhere, which may be where it was already. */
  visits = 0;
  private stop: (() => void) | null = null;

  constructor(
    private readonly address: Pick<AddressBar, 'read' | 'push' | 'replace' | 'onChange'>,
  ) {
    this.route = routeOf(address.read());
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = this.address.onChange(this.readAddress);
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /** The id of the work the address names, when it names one. */
  get workId(): string | null {
    return this.route.view === 'work' ? this.route.id : null;
  }

  /** The tab the address names, when it names one. */
  get workTab(): WorkTab | null {
    return this.route.view === 'work' ? this.route.tab : null;
  }

  /** Goes to an address of the app, as a click on a link does. */
  go(address: string): void {
    this.visits += 1;
    if (address === this.address.read()) return;
    this.address.push(address);
    this.readAddress();
  }

  show(route: Route): void {
    this.go(addressOf(route));
  }

  /** Keeps a picked tab in the address, so a reload opens it again. `null`: none is picked any more. */
  pickTab(tab: WorkTab | null): void {
    if (this.route.view !== 'work') return;
    this.address.replace(addressOf({ ...this.route, tab }));
    this.readAddress();
  }

  private readAddress = (): void => {
    this.route = routeOf(this.address.read());
  };
}
