import type { Locator, Page } from '@playwright/test';

/** The question which folder to put on the board: that of a repository on this machine. */
export class AddRepositoryDialog {
  constructor(private readonly page: Page) {}

  get dialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Add a repository' });
  }

  /** Where the repository is on this machine. */
  get folder(): Locator {
    return this.dialog.getByRole('textbox', { name: 'Folder' });
  }

  /** Why T-Flow did not take the folder. */
  get problem(): Locator {
    return this.dialog.getByRole('alert');
  }

  get add(): Locator {
    return this.dialog.getByRole('button', { name: 'Add', exact: true });
  }

  get cancel(): Locator {
    return this.dialog.getByRole('button', { name: 'Cancel' });
  }

  /** Puts the repository in this folder on the board. */
  async open(folder: string): Promise<void> {
    await this.folder.fill(folder);
    await this.add.click();
  }
}
