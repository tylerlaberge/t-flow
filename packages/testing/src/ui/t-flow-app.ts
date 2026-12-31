import type { Locator, Page } from '@playwright/test';
import type { Work } from '../api/types.js';
import type { TFlowServer } from '../server/t-flow-server.js';
import { AddFlowDialog } from './add-flow-dialog.js';
import { AddRepositoryDialog } from './add-repository-dialog.js';
import { AddWorkDialog } from './add-work-dialog.js';
import { BoardPage } from './board-page.js';
import { FlowsPage } from './flows-page.js';
import { WorkPage } from './work-page.js';

/**
 * The app in a browser, as the developer sees it. Everything is found the way a person finds
 * it: by its role and its visible name. So these names are the words on the screen.
 */
export class TFlowApp {
  readonly board: BoardPage;
  readonly work: WorkPage;
  readonly flows: FlowsPage;
  readonly addWork: AddWorkDialog;
  readonly addFlow: AddFlowDialog;
  readonly addRepository: AddRepositoryDialog;

  constructor(
    readonly page: Page,
    private readonly server: Pick<TFlowServer, 'url' | 'urlWithKey' | 'cookie'>,
  ) {
    this.board = new BoardPage(page);
    this.work = new WorkPage(page);
    this.flows = new FlowsPage(page);
    this.addWork = new AddWorkDialog(page);
    this.addFlow = new AddFlowDialog(page);
    this.addRepository = new AddRepositoryDialog(page);
  }

  /** Gives the browser the key, as the address that `t-flow start` opens does. */
  async takeKey(): Promise<void> {
    const { url, cookie } = this.server;
    await this.page.context().addCookies([{ ...cookie, url, httpOnly: true, sameSite: 'Strict' }]);
  }

  /** Makes it a browser that never opened the address with the key. */
  async loseKey(): Promise<void> {
    await this.page.context().clearCookies();
  }

  // Getting somewhere

  /** Opens the address that `t-flow start` opens and prints. */
  async openWithKey(): Promise<void> {
    await this.page.goto(this.server.urlWithKey);
    await this.mounted();
  }

  /** Opens an address of the app's, whatever the page may show there. */
  async visit(path: string): Promise<void> {
    await this.page.goto(`${this.server.url}${path}`);
  }

  async openBoard(): Promise<void> {
    await this.page.goto(`${this.server.url}/`);
    await this.mounted();
  }

  /** Opens the board as `t-flow start` does in this repository: `ledger`. */
  async openBoardIn(repository: string): Promise<void> {
    await this.page.goto(`${this.server.url}/?in=${repository}`);
    await this.mounted();
  }

  async openFlows(): Promise<void> {
    await this.page.goto(`${this.server.url}/flows`);
    await this.mounted();
  }

  /** Opens a piece of work by its address, as a bookmark or a notification would. */
  async openWork(
    work: Pick<Work, 'id'>,
    tab?: 'session' | 'handoff' | 'attachments' | 'details' | 'history',
  ): Promise<void> {
    await this.page.goto(`${this.server.url}/work/${work.id}${tab ? `?tab=${tab}` : ''}`);
    await this.mounted();
  }

  /** The app has drawn its frame, so keys and clicks reach it. */
  private async mounted(): Promise<void> {
    await this.statusBar.waitFor();
  }

  // The frame around every view

  /** The wordmark: T-FLOW, with its version on a plate of its own. */
  get wordmark(): Locator {
    return this.page.getByRole('link', { name: 'T-Flow 1000, the board' });
  }

  /** The repository T-Flow was opened in, in the top bar. */
  get repository(): Locator {
    return this.page.getByRole('banner').getByTitle(/^The repository /);
  }

  viewLink(name: 'Board' | 'Flows'): Locator {
    return this.page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name });
  }

  /** A button of the top bar, by its name: "Pause all". One with a key says that after it: "Add work A". */
  topBarButton(name: string): Locator {
    return this.page.getByRole('banner').getByRole('button', { name });
  }

  /** How many agents run against the limit, and how much work is queued: `4/4 +1 queued`. */
  get agentsMeter(): Locator {
    return this.page.getByRole('status', { name: 'Agents' });
  }

  /** Pauses every agent, and all work that waits for one. There while there is anything to pause. */
  get pauseAll(): Locator {
    return this.topBarButton('Pause all');
  }

  /** Resumes all paused work. There while any is paused. */
  get resumeAll(): Locator {
    return this.topBarButton('Resume all');
  }

  /** The pill that counts what waits on the human: `2 need you`, `1 needs you`, `All clear`. */
  get attention(): Locator {
    return this.page.getByRole('button', { name: /need you|needs you|All clear/ });
  }

  /** The list the pill opens: each thing waiting, oldest first. */
  get waitingList(): Locator {
    return this.page.getByRole('region', { name: 'Waiting on you' });
  }

  get addWorkButton(): Locator {
    return this.topBarButton('Add work');
  }

  /** The bar along the bottom: the link to the server, the day's tokens, the version. */
  get statusBar(): Locator {
    return this.page.getByRole('contentinfo');
  }

  /** How much of one of the Claude plan's limits is used, as a meter in the status bar. */
  limit(name: '5-hour limit' | 'Weekly limit'): Locator {
    return this.statusBar.getByRole('meter', { name });
  }

  /** How many heavy commands run and wait, in the status bar: `heavy 1/2 · 1 waiting`. */
  get heavyCommands(): Locator {
    return this.statusBar.getByRole('status', { name: 'Heavy commands' });
  }

  /** What agents may do without asking, in the status bar: `permissions auto`. */
  get permissions(): Locator {
    return this.statusBar.getByRole('status', { name: 'Permissions' });
  }

  /** The page shown in place of the app, in a browser that does not have the key. */
  get noKey(): Locator {
    return this.page.getByRole('main').filter({ hasText: 'This page has no key' });
  }

  /** The question asked before anything else in a repository the human has not trusted yet. */
  get trustQuestion(): Locator {
    return this.page.getByRole('dialog', { name: 'Do you trust this repository?' });
  }

  get trustButton(): Locator {
    return this.trustQuestion.getByRole('button', { name: 'Trust this repository' });
  }

  /** Leaves the question for later, where there is a board to go to meanwhile. */
  get trustLater(): Locator {
    return this.trustQuestion.getByRole('button', { name: 'Not now' });
  }

  /** The answer that the repository is one of the board, come back in a new copy. */
  get trustAsTheSame(): Locator {
    return this.trustQuestion.getByRole('button', { name: 'Trust it, and go on with its work' });
  }

  /** The answer that it is a repository of its own. */
  get trustAsAnother(): Locator {
    return this.trustQuestion.getByRole('button', { name: 'Trust it as another repository' });
  }

  /** The mark in the top bar while the question is left for later. It asks again. */
  get notTrustedYet(): Locator {
    return this.page.getByRole('banner').getByRole('button', { name: 'Not trusted yet' });
  }

  /** The banner shown while the server cannot be reached. */
  get linkLost(): Locator {
    return this.page.getByRole('alert').filter({ hasText: 'Link lost' });
  }

  /** The banner shown once the server is back with the work an earlier one left. */
  get restored(): Locator {
    return this.page.getByRole('status').filter({ hasText: 'Restored' });
  }

  /** The sheet of keyboard shortcuts. */
  get keys(): Locator {
    return this.page.getByRole('dialog', { name: 'Keys' });
  }

  // The page as the browser holds it

  title(): Promise<string> {
    return this.page.title();
  }

  favicon(): Promise<string | null> {
    return this.page.locator('link[rel="icon"]').getAttribute('href');
  }

  /** True when the page is wider than its window and scrolls sideways. */
  scrollsSideways(): Promise<boolean> {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  }

  /**
   * Stands in for the browser's notifications, and for the developer looking at another window
   * when `away` is true. Call it before opening the app. `notifications()` reads what was raised.
   */
  async watchNotifications(options: { away: boolean }): Promise<void> {
    await this.page.addInitScript((away) => {
      const raised: { title: string; body: string }[] = [];
      class RecordedNotification {
        static permission = 'granted';
        static requestPermission = async () => 'granted';
        onclick: (() => void) | null = null;
        constructor(title: string, init: { body?: string } = {}) {
          raised.push({ title, body: init.body ?? '' });
        }
        close() {}
      }
      Object.assign(window, { Notification: RecordedNotification, raisedNotifications: raised });
      if (away) {
        Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' });
        Object.defineProperty(document, 'hidden', { get: () => true });
        document.hasFocus = () => false;
      }
    }, options.away);
  }

  /** From now on the developer looks at another window, as `watchNotifications({ away: true })` has it. */
  async turnAway(): Promise<void> {
    await this.page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { get: () => 'hidden' });
      Object.defineProperty(document, 'hidden', { get: () => true });
      document.hasFocus = () => false;
    });
  }

  notifications(): Promise<{ title: string; body: string }[]> {
    return this.page.evaluate(
      () =>
        (window as unknown as { raisedNotifications: { title: string; body: string }[] })
          .raisedNotifications,
    );
  }

  clipboard(): Promise<string> {
    return this.page.evaluate(() => navigator.clipboard.readText());
  }
}
