import { expect, type Page } from '@playwright/test';
import { AttachedFiles } from '@t-flow/testing/features/attached-files';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then, When } from 'quickpickle';
import { OutsideRequests } from './outside-requests';

// Files of a piece of work that the human opens by themselves, outside of the app, or looks at in it.

/** The smallest recording that a browser can play. The sample recording has only a video's name. */
const ONE_FRAME_OF_VIDEO =
  'GkXfo0AgQoaBAUL3gQFC8oEEQvOBCEKCQAR3ZWJtQoeBAkKFgQIYU4BnQI0VSalmQCgq17FAAw9CQE2AQAZ3aGFtbXlXQUAGd2hhbW15RIlACECPQAAAAAAAFlSua0AxrkAu14EBY8WBAZyBACK1nEADdW5khkAFVl9WUDglhohAA1ZQOIOBAeBABrCBCLqBCB9DtnVAIueBAKNAHIEAAIAwAQCdASoIAAgAAUAmJaQAA3AA/vz0AAA=';

/** The page that a file was opened in. */
class OpenedFile {
  page: Page | null = null;

  get shown(): Page {
    if (!this.page) throw new Error('No step before this one opens a file by itself.');
    return this.page;
  }
}

Given(
  'its agent wrote this into the file {string} of its worktree:',
  async (world: TFlowWorld, path: string, content: DocString) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).writes(path, `${content}`);
  },
);

Given(
  'its agent made a recording of one frame, {string}, in its worktree',
  async (world: TFlowWorld, path: string) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).writes(path, Buffer.from(ONE_FRAME_OF_VIDEO, 'base64'));
  },
);

/** By its address, in a browser that has the key. It is watched for what it asks of pictures.example. */
When('the human opens the file {string} by itself', async (world: TFlowWorld, name: string) => {
  const { server } = await world.tFlow();
  const page = await world.barePage();
  await world.its(OutsideRequests).watch(page);
  const { url, cookie } = server;
  await page.context().addCookies([{ ...cookie, url, httpOnly: true, sameSite: 'Strict' }]);
  const file = world.its(AttachedFiles).called(name);
  await page.goto(new URL(file.url, url).href);
  world.its(OpenedFile).page = page;
});

/** How wide a picture is in itself. A picture that was not loaded has no width. */
const widthOf = (page: Page, name: string) =>
  page.getByAltText(name).evaluate((image: HTMLImageElement) => image.naturalWidth);

Then(
  'the heading {string} is drawn in the color {string}',
  async (world: TFlowWorld, heading: string, color: string) => {
    const { shown } = world.its(OpenedFile);
    await expect(shown.getByRole('heading', { name: heading })).toHaveCSS('color', color);
  },
);

Then('the picture {string} is drawn', async (world: TFlowWorld, name: string) => {
  expect(await widthOf(world.its(OpenedFile).shown, name)).toBeGreaterThan(0);
});

Then('the picture {string} is not drawn', async (world: TFlowWorld, name: string) => {
  expect(await widthOf(world.its(OpenedFile).shown, name)).toBe(0);
});

/** The script of the file would have given the page this title. */
Then('the title of that page is not {string}', async (world: TFlowWorld, title: string) => {
  await expect(world.its(OpenedFile).shown).not.toHaveTitle(title);
});

Then('that page is the picture alone, and it is drawn', async (world: TFlowWorld) => {
  const picture = world.its(OpenedFile).shown.locator('img');
  await expect(picture).toHaveCount(1);
  const width = await picture.evaluate((image: HTMLImageElement) => image.naturalWidth);
  expect(width).toBeGreaterThan(0);
});

// In the app

Then('the app draws the picture', async (world: TFlowWorld) => {
  const { image } = (await world.app()).work.attachments;
  await expect
    .poll(() => image.evaluate((drawn: HTMLImageElement) => drawn.naturalWidth))
    .toBeGreaterThan(0);
});

/** The browser has read what kind of recording it is, and how long. */
Then('the recording in the app can be played', async (world: TFlowWorld) => {
  const { player } = (await world.app()).work.attachments;
  await expect
    .poll(() => player.evaluate((video: HTMLVideoElement) => video.readyState))
    .toBeGreaterThan(0);
});
