import { expect, type Page } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';

/** A page of someone else's, with a frame in it. */
class OtherPage {
  page: Page | null = null;
}

When('another page shows the app inside its own', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  const page = await world.barePage();
  await page.setContent(`<iframe src="${server.url}/"></iframe>`);
  world.its(OtherPage).page = page;
});

/** That is the page that the browser puts in the place of one that it may not show there. */
Then('the browser shows an error there, and not the app', async (world: TFlowWorld) => {
  const { page } = world.its(OtherPage);
  await expect.poll(() => page?.frames()[1]?.url()).toBe('chrome-error://chromewebdata/');
});
