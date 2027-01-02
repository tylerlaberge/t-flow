import type { Locator } from '@playwright/test';

/**
 * What the app says where T-Flow did not do what the human asked of it, and for an error that is kept: why,
 * and for an error that T-Flow did not foresee a click away all that is known of it.
 */
export class WhatWentWrong {
  constructor(private readonly within: Locator) {}

  /** The reason, in the place where the human asked. It is read out as it comes. */
  get reason(): Locator {
    return this.within.getByRole('alert');
  }

  /** Shows the details, and puts them away again. `aria-expanded` says which. */
  get detailsButton(): Locator {
    return this.within.getByRole('button', { name: 'Details', exact: true });
  }

  /** What the error said, and where in T-Flow it came from. */
  get details(): Locator {
    return this.within.getByRole('region', { name: 'Details', exact: true });
  }

  /** Puts the reason and the details on the clipboard. */
  get copy(): Locator {
    return this.within.getByRole('button', { name: 'Copy', exact: true });
  }
}
