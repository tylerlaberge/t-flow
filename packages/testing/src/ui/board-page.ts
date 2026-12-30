import type { Locator, Page } from '@playwright/test';
import { Timeline } from './timeline.js';

const SECTIONS = ['Needs you', 'In flight', 'On hold', 'Done today'];

const LINKS = ['Review', 'Answer', 'Mark done'];

const ACTIONS = [
  'Retry',
  'Resume',
  'Start now',
  'Pause the agent',
  'Pause the work',
  'Message the agent',
  'Trust…',
];

/** The name, if it is one of those there are. A misspelled one is never there, which a test may expect. */
function oneOf(names: string[], name: string): string {
  if (names.includes(name)) return name;
  throw new Error(`The board has no "${name}". It has: ${names.join(', ')}.`);
}

/** One piece of work on the board: a row that reads, left to right, as a sentence. */
export class BoardRow {
  readonly timeline: Timeline;

  constructor(readonly row: Locator) {
    this.timeline = new Timeline(row);
  }

  /** The row's title, which opens the work. */
  get title(): Locator {
    return this.row.getByRole('heading', { level: 3 }).getByRole('link');
  }

  /** The mark at the row's edge, named for the work's state: "Agent working", "Failed". */
  stateMark(name: string): Locator {
    return this.row.getByRole('img', { name, exact: true });
  }

  /** The tag that says whose turn it is: Agent, You, Failed, Queued, Paused, Interrupted. */
  turn(name: string): Locator {
    return this.row.getByText(name, { exact: true });
  }

  /** A link that opens the work where the human is needed: Review, Answer, Mark done. */
  open(name: string): Locator {
    return this.row.getByRole('link', { name: oneOf(LINKS, name), exact: true });
  }

  /** A button that acts from the row: Retry, Resume, Start now, Pause the agent, Pause the work, Trust…. */
  action(name: string): Locator {
    return this.row.getByRole('button', { name: oneOf(ACTIONS, name), exact: true });
  }

  /** Either of the two, for a test to which it is one what the human can do from the row. */
  linkOrButton(name: string): Locator {
    const named = { name: oneOf([...LINKS, ...ACTIONS], name), exact: true };
    return this.row.getByRole('link', named).or(this.row.getByRole('button', named));
  }

  /**
   * Whether an action can be seen as the row stands, with the pointer elsewhere. A test finds a
   * button that is there and drawn with no color at all, which a person does not.
   */
  async shows(name: string): Promise<boolean> {
    return this.action(name).evaluate((button) =>
      button.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    );
  }

  /** The model its agent runs with, by its name: "Opus 5.6". */
  model(name: string): Locator {
    return this.row.getByText(name, { exact: true });
  }

  /** The name of the repository its work is in. */
  get repository(): Locator {
    return this.row.getByTitle(/^Works in /);
  }

  /** What its work is linked to, the first few of it. */
  get links(): Locator {
    return this.row.getByRole('list', { name: 'Links' }).getByRole('link');
  }

  /** What stands for the links that a row has no room for: `+2`. It opens them all. */
  get moreLinks(): Locator {
    return this.row.getByRole('link', { name: /^\d+ more links?$/ });
  }

  /** The parts of the row that the words of the part before them are drawn over, by their class. */
  coveredParts(): Promise<string[]> {
    return this.row.evaluate((row) => {
      /** Where the last of an element's words end that can be seen: some are cut off by what they are in. */
      const endOfWords = (part: Element) => {
        const words = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
        let end = 0;
        while (words.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(words.currentNode);
          let { right } = range.getBoundingClientRect();
          for (let at = words.currentNode.parentElement; at && at !== row; at = at.parentElement) {
            if (getComputedStyle(at).overflowX === 'visible') continue;
            right = Math.min(right, at.getBoundingClientRect().right);
          }
          end = Math.max(end, right);
        }
        return end;
      };
      const parts = [...row.children]
        .filter((part) => part.getBoundingClientRect().width > 0)
        .map((part) => ({
          name: part.className,
          from: part.getBoundingClientRect().left,
          to: endOfWords(part),
        }))
        .sort((one, other) => one.from - other.from);
      return parts
        .filter(({ from }, at) => parts.slice(0, at).some(({ to }) => to > from + 1))
        .map(({ name }) => name);
    });
  }

  /** On how many lines the words of the row stand that can be seen: words side by side are on one. */
  linesOfWords(): Promise<number> {
    return this.row.evaluate((row) => {
      const lines: { top: number; bottom: number }[] = [];
      const words = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(words.currentNode);
        for (const { top, bottom, width } of range.getClientRects()) {
          if (width === 0) continue;
          const middle = (top + bottom) / 2;
          const line = lines.find((one) => one.top < middle && middle < one.bottom);
          if (!line) lines.push({ top, bottom });
        }
      }
      return lines.length;
    });
  }

  /** The color that name is drawn in. */
  colorOfRepository(): Promise<string> {
    return this.repository.evaluate((name) => getComputedStyle(name).color);
  }

  /** The chip a row carries from its second cycle on. */
  get cycle(): Locator {
    return this.row.getByText(/^Cycle \d+$/);
  }
}

/** The board: every piece of work as a row, in sections. */
export class BoardPage {
  constructor(private readonly page: Page) {}

  section(name: string): Locator {
    return this.page.getByRole('region', { name: oneOf(SECTIONS, name) });
  }

  /** The heading of a section, which carries its count: "Needs you 02". */
  heading(name: string): Locator {
    return this.section(name).getByRole('heading', { level: 2 });
  }

  /** The row of the work with this title, wherever it is on the board. */
  row(title: string): BoardRow {
    return new BoardRow(this.page.getByRole('article', { name: title, exact: true }));
  }

  /** The row of the work with this title, if it is in this section. */
  rowIn(section: string, title: string): BoardRow {
    return new BoardRow(this.section(section).getByRole('article', { name: title, exact: true }));
  }

  /** Every row of a section, top to bottom. Read their titles with `toHaveText([...])`. */
  titlesIn(section: string): Locator {
    return this.section(section).getByRole('heading', { level: 3 });
  }

  /** The line that opens the folded Done section. */
  get showDone(): Locator {
    return this.section('Done today').getByRole('button', { name: /Done today/ });
  }

  /** What the board says when it is opened in no repository, and T-Flow knows of none. */
  get noRepositoryHeading(): Locator {
    return this.page.getByRole('heading', { name: 'No repository yet.' });
  }

  // A developer who has opened T-Flow in no repository yet

  /** The button of that board that opens the Add a repository form. */
  get emptyAddRepository(): Locator {
    return this.page.getByRole('main').getByRole('button', { name: 'Add a repository' });
  }

  // A developer with no flows yet

  get noFlowsHeading(): Locator {
    return this.page.getByRole('heading', { name: 'No flows yet.' });
  }

  /** The button of the empty board that opens the Add a flow form. */
  get emptyAddFlow(): Locator {
    return this.page.getByRole('main').getByRole('button', { name: 'Add a flow' });
  }

  // The first run, before any work

  get emptyHeading(): Locator {
    return this.page.getByRole('heading', { name: 'The line is clear.' });
  }

  get emptyAddWork(): Locator {
    return this.page.getByRole('main').getByRole('button', { name: 'Add work' });
  }

  get seeYourFlows(): Locator {
    return this.page.getByRole('link', { name: 'See your flows' });
  }

  /** The default flow, drawn on the empty board. */
  get defaultFlow(): Locator {
    return this.page.getByRole('group', { name: 'Your default flow' });
  }

  get startupChecks(): Locator {
    return this.page.getByRole('list', { name: 'Checks at start-up' }).getByRole('listitem');
  }
}
