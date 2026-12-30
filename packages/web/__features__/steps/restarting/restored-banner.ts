import type { Project } from '@t-flow/contract';
import { enableStaticRendering } from 'mobx-react-lite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StoresContext } from '../../../src/app/app-context';
import { AppStores } from '../../../src/app/app-stores';
import { Banners } from '../../../src/views/shell/banners';
import { FakeServices } from '../../fakes/services';
import { World } from '../../fakes/world';

type Restored = NonNullable<Project['restored']>;

const NOTHING: Required<Restored> = { resumed: 0, gatesOpen: 0, waitingOnYou: 0, lost: 0 };

/** What a restart found, by the words that a scenario has for it after the count. */
const FOUND: readonly [RegExp, keyof Restored][] = [
  [/went on$/, 'resumed'],
  [/open$/, 'gatesOpen'],
  [/cut off in a command$/, 'waitingOnYou'],
  [/gone$/, 'lost'],
];

/** The banner "Restored" of an app that is in no browser, as it is drawn from what a server says it took up. */
export class RestoredBanner {
  private readonly server = new World();
  private app: { stores: AppStores; services: FakeServices } | null = null;

  /** `2 gates were open`: how many of what, and nothing else. */
  isAfter(what: string): void {
    const [, count = ''] = /^(\d+) /.exec(what) ?? [];
    const [, field] = FOUND.find(([words]) => words.test(what)) ?? [];
    if (count === '' || field === undefined) throw new Error(`No restart finds that ${what}.`);
    this.server.project.restored = { ...NOTHING, [field]: Number(count) };
  }

  /** Opens the app, and has it load what the server says. */
  async open(): Promise<void> {
    enableStaticRendering(true);
    const services = new FakeServices(this.server.answers);
    const stores = new AppStores(services);
    this.app = { stores, services };
    stores.mount();
    await this.settle();
  }

  dismiss(): void {
    this.opened.stores.shell.dismissRestored();
  }

  /** The stream of events breaks, and is made again. The server is the same one all the while. */
  async losesItsLinkForAMoment(): Promise<void> {
    const { stores, services } = this.opened;
    services.events.drop();
    if (!stores.link.isLost) throw new Error('The app did not see that its link was lost.');
    stores.link.retryNow();
    await this.settle();
  }

  get isLinked(): boolean {
    return this.opened.stores.link.word === 'LINKED';
  }

  /** What a reader gets of all banners now, without the markup. */
  get words(): string {
    const banners = createElement(Banners);
    const drawn = createElement(StoresContext, { value: this.opened.stores }, banners);
    return renderToStaticMarkup(drawn).replace(/<[^>]+>/g, '');
  }

  private get opened() {
    if (this.app === null) throw new Error('The app was not opened yet.');
    return this.app;
  }

  private async settle(): Promise<void> {
    await new Promise((resolve) => setImmediate(resolve));
  }
}
