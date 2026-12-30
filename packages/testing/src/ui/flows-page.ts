import type { Locator, Page } from '@playwright/test';
import { Timeline } from './timeline.js';

/** The Flows view: each configured flow, drawn and tabled, and the button that adds one. */
export class FlowsPage {
  constructor(private readonly page: Page) {}

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Flows' });
  }

  /** Opens the Add a flow form. */
  get addFlow(): Locator {
    return this.page.getByRole('main').getByRole('button', { name: 'Add a flow' });
  }

  /** What the view says in place of flows, while the repository has none. */
  get noFlowsHeading(): Locator {
    return this.page.getByRole('heading', { name: 'No flows yet.' });
  }

  /** The flows file, by its path in the repository. */
  get file(): Locator {
    return this.page.getByRole('group', { name: 'The flows file' });
  }

  get copyPath(): Locator {
    return this.file.getByRole('button', { name: 'Copy path' });
  }

  /** What is wrong with the file on disk, when it is not valid. */
  get problem(): Locator {
    return this.page.getByRole('alert');
  }

  /** The names of the flows, in order. */
  get names(): Locator {
    return this.page.getByRole('main').getByRole('heading', { level: 2 });
  }

  /** One flow: its heading, its shape in a line, its timeline and its table. */
  flow(name: string): Locator {
    return this.page.getByRole('region', { name, exact: true });
  }

  timeline(flowName: string): Timeline {
    return new Timeline(this.flow(flowName));
  }

  /** The row of a step in a flow's table: its stage, who does it, what the agent is told, where changes return. */
  step(flowName: string, stepName: string): Locator {
    return this.flow(flowName).getByRole('row').filter({ hasText: stepName });
  }

  /**
   * The table of a flow as it reads: its header, then a row for each step, each cell as its words. A
   * stage stands in the row of its first step alone, so its cell is empty in the rows below.
   */
  table(flowName: string): Promise<string[][]> {
    return this.flow(flowName)
      .getByRole('table')
      .evaluate((table) => {
        const wordsOf = (part: Node): string =>
          part instanceof Text
            ? part.data
            : [...part.childNodes].map(wordsOf).filter(Boolean).join(' ');
        const rows = [...table.querySelectorAll('tr')].map((row) =>
          [...row.children].map((cell) => wordsOf(cell).replace(/\s+/g, ' ').trim()),
        );
        const width = rows[0]?.length ?? 0;
        return rows.map((row) => [...Array(width - row.length).fill(''), ...row]);
      });
  }
}
