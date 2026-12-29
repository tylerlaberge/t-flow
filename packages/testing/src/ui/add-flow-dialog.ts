import type { Locator, Page } from '@playwright/test';
import { Timeline } from './timeline.js';

/**
 * The Add a flow form: a box to describe the flow in, examples to start from, and then the flow
 * Claude wrote from the description, to look at before it is added.
 */
export class AddFlowDialog {
  constructor(private readonly page: Page) {}

  get dialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Add a flow' });
  }

  // Describing the flow

  get description(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Describe the flow' });
  }

  /** The descriptions to start from, each a button named for the flow it describes. */
  get examples(): Locator {
    return this.dialog.getByRole('group', { name: 'Examples' }).getByRole('button');
  }

  example(name: string): Locator {
    return this.dialog
      .getByRole('group', { name: 'Examples' })
      .getByRole('button', { name, exact: true });
  }

  get write(): Locator {
    return this.dialog.getByRole('button', { name: 'Write the flow' });
  }

  /** The line that says Claude is at work on the flow. */
  get writing(): Locator {
    return this.dialog.getByRole('status');
  }

  /** What went wrong, when Claude could not be asked, wrote no valid flow, or the flow could not be added. */
  get problem(): Locator {
    return this.dialog.getByRole('alert');
  }

  /** Any button of the form, by its name. Command and Enter stand on one of them, after its name. */
  button(name: string): Locator {
    return this.dialog.getByRole('button', { name });
  }

  /** Either box: `Describe the flow`, or `What to change`. */
  box(name: string): Locator {
    return this.dialog.getByRole('textbox', { name });
  }

  // The flow Claude wrote

  /** The draft: the flow's name, what it takes, its shape in a line, its timeline and its table. */
  get draft(): Locator {
    return this.dialog.getByRole('region', { name: 'The flow Claude wrote' });
  }

  get timeline(): Timeline {
    return new Timeline(this.draft);
  }

  /** The row of a step in the draft's table: its stage, who does it, and what the agent is told. */
  step(stepName: string): Locator {
    return this.draft.getByRole('row').filter({ hasText: stepName });
  }

  /** Every step in the draft's table, in the order of the flow. */
  get steps(): Locator {
    return this.draft.getByRole('row').filter({ has: this.page.getByRole('cell') });
  }

  get changes(): Locator {
    return this.dialog.getByRole('textbox', { name: 'What to change' });
  }

  get rewrite(): Locator {
    return this.dialog.getByRole('button', { name: 'Rewrite it' });
  }

  get add(): Locator {
    return this.dialog.getByRole('button', { name: 'Add flow', exact: true });
  }

  get startOver(): Locator {
    return this.dialog.getByRole('button', { name: 'Start over' });
  }

  // Leaving

  get cancel(): Locator {
    return this.dialog.getByRole('button', { name: 'Cancel' });
  }

  get close(): Locator {
    return this.dialog.getByRole('button', { name: 'Close' });
  }

  /** Clicks on the page beside the form, in the corner of the window that it never covers. */
  async clickBeside(): Promise<void> {
    await this.page.mouse.click(5, 5);
  }

  /** Describes a flow and asks Claude to write it. */
  async describe(description: string): Promise<void> {
    await this.description.fill(description);
    await this.write.click();
  }
}
