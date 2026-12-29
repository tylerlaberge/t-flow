import type { Browser, BrowserContext } from '@playwright/test';

export interface WindowSize {
  width: number;
  height: number;
}

/**
 * The browser that the scenarios of a feature share, started when the first of them needs it. Each has
 * a window of its own in it, which knows nothing of the others.
 */
export class SharedBrowser {
  private started: Promise<Browser> | null = null;

  async open(viewport: WindowSize): Promise<BrowserContext> {
    // Here and not at the top: most features of the server never need a browser.
    const { chromium, devices } = await import('@playwright/test');
    this.started ??= chromium.launch();
    const browser = await this.started;
    return browser.newContext({ ...devices['Desktop Chrome'], viewport });
  }

  async close(): Promise<void> {
    const browser = await this.started;
    this.started = null;
    await browser?.close();
  }
}
