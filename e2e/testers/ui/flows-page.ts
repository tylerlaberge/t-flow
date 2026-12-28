import type { Locator, Page } from '@playwright/test';
import { Timeline } from './timeline.js';

/** The Flows view: each configured flow, drawn and tabled. Read only. */
export class FlowsPage {
  constructor(private readonly page: Page) {}

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1, name: 'Flows' });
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
}
