import type { Locator } from '@playwright/test';

/**
 * The Attachments tab: the picked file shown large (a recording plays in place), and under it
 * every file of the work, each with who added it and at which stage.
 */
export class AttachmentsPanel {
  constructor(private readonly panel: Locator) {}

  /** Shown when the work has no attachments. */
  get empty(): Locator {
    return this.panel.getByText(
      'No attachments yet. Files you add, and recordings the agent makes as proof, appear here.',
    );
  }

  /** All, From the agent or From you, each with its count. */
  filter(name: 'All' | 'From the agent' | 'From you'): Locator {
    return this.panel
      .getByRole('group', { name: 'Show' })
      .getByRole('button', { name: new RegExp(`^${name} \\d+$`) });
  }

  /** Every file, oldest first. */
  get files(): Locator {
    return this.panel.getByRole('list', { name: 'Files' }).getByRole('listitem');
  }

  file(name: string): Locator {
    return this.files.filter({ hasText: name });
  }

  /** The file that is picked, shown large with its caption and who added it. */
  get picked(): Locator {
    return this.panel.getByRole('figure');
  }

  /** The player of a picked recording. */
  get player(): Locator {
    return this.picked.locator('video');
  }

  /** A picked screenshot. */
  get image(): Locator {
    return this.picked.getByRole('img');
  }

  get download(): Locator {
    return this.picked.getByRole('link', { name: 'Download' });
  }

  /** The file picker behind "Add a file". */
  get fileInput(): Locator {
    return this.panel.locator('input[type="file"]');
  }
}
