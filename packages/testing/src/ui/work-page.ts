import type { Locator, Page } from '@playwright/test';
import { AttachmentsPanel } from './attachments-panel.js';
import { HandoffPanel } from './handoff-panel.js';
import { SessionPane } from './session-pane.js';
import { Timeline } from './timeline.js';

/** "Session" is a tab in a narrow window alone. In a wider one the session stands beside the tabs. */
export type WorkTab = 'Session' | 'Handoff' | 'Attachments' | 'Details' | 'History';

/**
 * One piece of work, opened. The board folds into a rail on the left. The rest is the work: its
 * header and large timeline, the agent's session, and a side pane with four tabs.
 */
export class WorkPage {
  readonly timeline: Timeline;
  readonly session: SessionPane;
  readonly handoff: HandoffPanel;
  readonly attachments: AttachmentsPanel;

  constructor(private readonly page: Page) {
    this.timeline = new Timeline(page.getByRole('main'));
    this.session = new SessionPane(page);
    this.handoff = new HandoffPanel(this.panel);
    this.attachments = new AttachmentsPanel(this.panel);
  }

  // The header

  get title(): Locator {
    return this.page.getByRole('heading', { level: 1 });
  }

  /** The tag beside the title: "Agent" while the agent has the work, "Your turn" when the human does. */
  turn(
    name: 'Agent' | 'Your turn' | 'Failed' | 'Queued' | 'Paused' | 'Interrupted' | 'Done',
  ): Locator {
    return this.header.getByText(name, { exact: true });
  }

  /** What the work is linked to: what it came from, then what its agent handed over. */
  get links(): Locator {
    return this.header.getByRole('list', { name: 'Links' }).getByRole('link');
  }

  /** One of them, by what it is called: `#412`, `PR #441`, `MR !34`, `PAY-123`. */
  link(name: string): Locator {
    return this.links.filter({ hasText: startingWith(name) });
  }

  /** What stands for the links that the header has no room for. It opens Details. */
  get moreLinks(): Locator {
    return this.header.getByRole('button', { name: /^\d+ more links?$/ });
  }

  /** The branch, as a button that copies its name. */
  get branch(): Locator {
    return this.header.getByRole('button', { name: /^Copy the branch name/ });
  }

  /** The chip that says which cycle the work is on, and opens History. */
  get cycle(): Locator {
    return this.header.getByRole('button', { name: /^Cycle \d+$/ });
  }

  get pause(): Locator {
    return this.header.getByRole('button', { name: 'Pause', exact: true });
  }

  get resume(): Locator {
    return this.header.getByRole('button', { name: 'Resume', exact: true });
  }

  /** How full the agent's context is, as a meter: `ctx 23%`. */
  get context(): Locator {
    return this.header.getByRole('meter', { name: 'Context' });
  }

  /** The menu of what is rarely done: stop and discard. */
  get more(): Locator {
    return this.header.getByRole('button', { name: /^More/ });
  }

  menuItem(name: string): Locator {
    return this.page.getByRole('menuitem', { name });
  }

  /** The question asked before work is discarded. */
  get confirmDiscard(): Locator {
    return this.page.getByRole('alertdialog', { name: 'Stop and discard this work?' });
  }

  /** Shown in place of the work when the address names none. */
  get notFound(): Locator {
    return this.page.getByRole('heading', { name: 'No such work' });
  }

  // The rail: the board, folded

  get rail(): Locator {
    return this.page.getByRole('navigation', { name: 'All work' });
  }

  railItem(title: string): Locator {
    return this.rail.getByRole('link', { name: startingWith(title) });
  }

  // The side pane

  tab(name: WorkTab): Locator {
    return this.about.getByRole('tab', { name: startingWith(name) });
  }

  /** The tab that is open now. */
  get openTab(): Locator {
    return this.about.getByRole('tab', { selected: true });
  }

  /** What the open tab beside the session shows. */
  get panel(): Locator {
    return this.about.getByRole('tabpanel');
  }

  // Details

  /** A section of Details by its heading: Now, The work, Facts, Time, this cycle. */
  details(heading: 'Now' | 'The work' | 'Facts' | 'Time, this cycle'): Locator {
    return this.panel.getByRole('region', { name: heading });
  }

  /**
   * The value of one fact: Repository, Links, Flow, Model, Cycle, Branch, Worktree, Tokens,
   * Context. The facts are a description list, so a value is the `dd` after the `dt` that names it.
   */
  fact(name: string): Locator {
    return this.details('Facts')
      .locator('dt')
      .filter({ hasText: exactly(name) })
      .locator('xpath=following-sibling::dd[1]');
  }

  get todoList(): Locator {
    return this.details('Now').getByRole('list', { name: /^The agent's todo list/ });
  }

  // History

  /** One cycle of the history, newest first. */
  cycleOfHistory(cycle: number): Locator {
    return this.panel.getByRole('region', { name: new RegExp(`^Cycle ${cycle}\\b`) });
  }

  private get header(): Locator {
    return this.page.getByRole('main').getByRole('group', { name: 'This work' });
  }

  private get about(): Locator {
    return this.page.getByRole('region', { name: 'About this work' });
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function startingWith(text: string): RegExp {
  return new RegExp(`^${escapeRegExp(text)}`);
}

function exactly(text: string): RegExp {
  return new RegExp(`^${escapeRegExp(text)}$`);
}
