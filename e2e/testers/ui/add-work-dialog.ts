import type { Locator, Page } from '@playwright/test';

/** The Add work form: where the work comes from, which flow it follows, and what goes with it. */
export class AddWorkDialog {
  constructor(private readonly page: Page) {}

  get dialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Add work' });
  }

  /** The choice between the two ways to say what the work is, when the flow takes either. */
  get sources(): Locator {
    return this.dialog.getByRole('group', { name: 'Where the work comes from' });
  }

  /** The two ways to say what the work is. */
  source(name: 'GitHub issue' | 'Describe it'): Locator {
    return this.dialog
      .getByRole('group', { name: 'Where the work comes from' })
      .getByRole('button', { name });
  }

  // From an issue

  get issue(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Issue link or number' });
  }

  /** The issue as fetched from GitHub: its title, labels and body. */
  get preview(): Locator {
    return this.dialog.getByRole('region', { name: 'The issue' });
  }

  /** What is said in place of the preview when the issue cannot be read. */
  get issueProblem(): Locator {
    return this.dialog.getByRole('alert');
  }

  // In words

  get description(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Describe the work' });
  }

  // For both

  get note(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Anything to add for the agent (optional)' });
  }

  /** The flows to pick from, each drawn with its own shape. */
  get flows(): Locator {
    return this.dialog.getByRole('radiogroup', { name: 'Flow' }).getByRole('radio');
  }

  flow(name: string): Locator {
    return this.dialog
      .getByRole('radiogroup', { name: 'Flow' })
      .getByRole('radio', { name: new RegExp(`^${name}`) });
  }

  /** The file picker behind the drop zone. */
  get fileInput(): Locator {
    return this.dialog.locator('input[type="file"]');
  }

  /** The files that will go with the work. */
  get files(): Locator {
    return this.dialog.getByRole('list', { name: 'Attachments' }).getByRole('listitem');
  }

  removeFile(name: string): Locator {
    return this.dialog.getByRole('button', { name: `Remove ${name}` });
  }

  /** The branch the work will get, as a box the human can rename it in. */
  get branch(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Branch' });
  }

  /** The footer's line: whether the work starts now or queues. */
  get whenItStarts(): Locator {
    return this.dialog.getByRole('status');
  }

  get start(): Locator {
    return this.dialog.getByRole('button', { name: /^Start work/ });
  }

  get cancel(): Locator {
    return this.dialog.getByRole('button', { name: 'Cancel' });
  }

  get close(): Locator {
    return this.dialog.getByRole('button', { name: 'Close' });
  }

  /** Describes a piece of work and starts it. */
  async describe(description: string): Promise<void> {
    await this.source('Describe it').click();
    await this.description.fill(description);
    await this.start.click();
  }
}
