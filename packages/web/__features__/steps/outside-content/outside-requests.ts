import type { Page } from '@playwright/test';

/** What a browser asks of pictures.example, a site that is not there: it never gets an answer. */
export class OutsideRequests {
  readonly asked: string[] = [];

  /** Every request that leaves the page, from now on. */
  async watch(page: Page): Promise<void> {
    await page.route('https://pictures.example/**', (route) => {
      this.asked.push(route.request().url());
      return route.abort();
    });
  }
}
