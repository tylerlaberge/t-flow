import type { Locator, Page } from '@playwright/test';

/**
 * The Add work form: which flow the work follows, what that flow takes (a link, or the
 * work in words), and what goes with it.
 */
export class AddWorkDialog {
  constructor(private readonly page: Page) {}

  get dialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Add work' });
  }

  // Where the work goes

  /** The repository the work goes to, as a list to pick from. */
  get repository(): Locator {
    return this.dialog.getByRole('combobox', { name: 'Repository' });
  }

  get repositories(): Locator {
    return this.repository.getByRole('option');
  }

  /** The repository that is picked now. */
  get pickedRepository(): Locator {
    return this.repository.locator('option:checked');
  }

  /** Puts a repository on the board that is not there yet, without leaving the form for good. */
  get addRepository(): Locator {
    return this.dialog.getByRole('button', { name: 'Add a repository…' });
  }

  // For a flow that takes a link

  get link(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Link' });
  }

  /** What T-Flow makes of the link: what it is called, and where. */
  get preview(): Locator {
    return this.dialog.getByRole('region', { name: 'The link' });
  }

  /** What is said in place of that when no work can start from what was typed. */
  get linkProblem(): Locator {
    return this.dialog.getByRole('alert');
  }

  /** What is said when the link is of a repository, and the work is not going there by itself. */
  get linkIsElsewhere(): Locator {
    return this.dialog.getByRole('note', { name: 'The repository of the link' });
  }

  /** What can be done about that: `Add it…`, `Trust…`. */
  get putRight(): Locator {
    return this.linkIsElsewhere.getByRole('button');
  }

  // For a flow that takes a description

  get description(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Describe the work' });
  }

  // For every flow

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

  /** The model the work's agent will run with, as a list to pick from. */
  get model(): Locator {
    return this.dialog.getByRole('combobox', { name: 'Model' });
  }

  /** The models to pick from. The first stands for picking none. */
  get models(): Locator {
    return this.model.getByRole('option');
  }

  /** The model that is picked now. */
  get pickedModel(): Locator {
    return this.model.locator('option:checked');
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

  /** Describes a piece of work, for a flow that takes a description, and starts it. */
  async describe(description: string): Promise<void> {
    await this.description.fill(description);
    await this.start.click();
  }
}
