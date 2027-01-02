import type { Locator, Page } from '@playwright/test';
import { WhatWentWrong } from './what-went-wrong.js';

/** One error in the list: when it was, what T-Flow could not do, why, and the work that it is about. */
export class ErrorRow extends WhatWentWrong {
  constructor(readonly row: Locator) {
    super(row);
  }

  /** The work that it is about, where that is still on the board. */
  get work(): Locator {
    return this.row.getByRole('link');
  }
}

/** The list of what went wrong in T-Flow since it was started. The status bar opens it. */
export class ErrorsDialog {
  constructor(private readonly page: Page) {}

  get dialog(): Locator {
    return this.page.getByRole('dialog', { name: 'Errors', exact: true });
  }

  /** Every error, the newest first. */
  get rows(): Locator {
    return this.dialog.getByRole('list', { name: 'Errors', exact: true }).getByRole('listitem');
  }

  /** The error of which the list says this. */
  saying(words: string): ErrorRow {
    return new ErrorRow(this.rows.filter({ hasText: words }));
  }

  get close(): Locator {
    return this.dialog.getByRole('button', { name: 'Close', exact: true });
  }
}
