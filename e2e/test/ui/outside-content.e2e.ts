import type { Page } from '@playwright/test';
import { expect, test } from '../../testers/fixtures.js';
import type { TFlowServer } from '../../testers/server/t-flow-server.js';

// An agent may have read hostile text, and a stranger may have written an issue. What they write is
// shown without the browser fetching anything for it: an address may carry data out, and asking
// for it alone tells its owner that someone is reading. A file an agent attached is held to the
// same when it is opened by itself. And no other page may show the app inside its own.

const PICTURE = 'https://pictures.example/trace.png?d=what-the-agent-knows';

/** A WebM file that a browser can play: the sample recording has only a video's name. */
const ONE_FRAME_OF_VIDEO =
  'GkXfo0AgQoaBAUL3gQFC8oEEQvOBCEKCQAR3ZWJtQoeBAkKFgQIYU4BnQI0VSalmQCgq17FAAw9CQE2AQAZ3aGFtbXlXQUAGd2hhbW15RIlACECPQAAAAAAAFlSua0AxrkAu14EBY8WBAZyBACK1nEADdW5khkAFVl9WUDglhohAA1ZQOIOBAeBABrCBCLqBCB9DtnVAIueBAKNAHIEAAIAwAQCdASoIAAgAAUAmJaQAA3AA/vz0AAA=';

/** Every request to the site of the picture that leaves the browser, from now on. */
async function requestsForThePicture(page: Page): Promise<string[]> {
  const asked: string[] = [];
  await page.route('https://pictures.example/**', (route) => {
    asked.push(route.request().url());
    return route.abort();
  });
  return asked;
}

test.describe('a picture in someone’s markdown is a link, and is fetched by nobody', () => {
  test('in what an agent hands over', async ({ app, works, agents }) => {
    const asked = await requestsForThePicture(app.page);
    const work = await works.add('Rate-limit the events API per API key');
    await agents
      .of(work)
      .handsOver({ title: 'Plan', summary: `Before ![the stack trace](${PICTURE}) after` });

    await app.openWork(work);

    const { summary } = app.work.handoff;
    const link = summary.getByRole('link', { name: 'the stack trace' });
    await expect(link).toHaveAttribute('href', PICTURE);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(summary.locator('img')).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test('in what an agent says, by its address when it has no name', async ({
    app,
    works,
    agents,
  }) => {
    const asked = await requestsForThePicture(app.page);
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);

    await agents.of(work).says(`Here is what I saw: ![](${PICTURE})`);

    const said = app.work.session.said('Here is what I saw');
    await expect(said.getByRole('link', { name: PICTURE })).toHaveAttribute('href', PICTURE);
    await expect(said.locator('img')).toHaveCount(0);
    expect(asked).toEqual([]);
  });

  test.describe('in an issue', () => {
    test.use({ defaultFlowTakes: 'issue' });

    test('that is only being previewed', async ({ app }) => {
      const asked = await requestsForThePicture(app.page);
      await app.openBoard();
      await app.addWorkButton.click();

      await app.addWork.issue.fill('464');

      const { preview } = app.addWork;
      await expect(preview.getByRole('link', { name: 'the stack trace' })).toBeVisible();
      await expect(preview.locator('img')).toHaveCount(0);
      expect(asked).toEqual([]);
    });
  });
});

/**
 * Gives a bare page the key, as the address that `t-flow start` opens does. These tests open a
 * file by itself, outside the app, and the file breaks its own policy on purpose.
 */
async function withTheKey(page: Page, server: TFlowServer): Promise<void> {
  const { url, cookie } = server;
  await page.context().addCookies([{ ...cookie, url, httpOnly: true, sameSite: 'Strict' }]);
}

test.describe('an attachment opened by itself', () => {
  test('a page shows its own styles and pictures, runs nothing and loads nothing', async ({
    page,
    server,
    works,
    agents,
  }) => {
    const asked = await requestsForThePicture(page);
    const dot = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    const work = await works.addAt('Implement');
    await agents.of(work).writes(
      'report.html',
      `<!doctype html>
      <link rel="stylesheet" href="https://pictures.example/report.css">
      <style>h1 { color: rgb(1, 2, 3); background: url(${PICTURE}) }</style>
      <h1>Report</h1>
      <img alt="of its own" src="${dot}"><img alt="from elsewhere" src="${PICTURE}">
      <script>document.title = 'run'</script>`,
    );
    const report = await agents.of(work).attaches('report.html');

    await withTheKey(page, server);
    await page.goto(new URL(report.url, server.url).href);

    const widthOf = (name: string) =>
      page.getByAltText(name).evaluate((image: HTMLImageElement) => image.naturalWidth);
    await expect(page.getByRole('heading', { name: 'Report' })).toHaveCSS('color', 'rgb(1, 2, 3)');
    expect(await widthOf('of its own')).toBe(1);
    expect(await widthOf('from elsewhere')).toBe(0);
    await expect(page).not.toHaveTitle('run');
    expect(asked).toEqual([]);
  });

  test('a picture still shows', async ({ page, server, api, works, samples }) => {
    const work = await works.addAt('Implement');
    const picture = await api.attach(work.id, samples.screenshot);

    await withTheKey(page, server);
    await page.goto(new URL(picture.url, server.url).href);

    const width = page.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth);
    expect(await width).toBeGreaterThan(0);
  });
});

// The policy of an attachment is about opening it. The app still draws it in its own page.
test.describe('an attachment in the app', () => {
  test('a picture is drawn', async ({ app, api, works, samples }) => {
    const work = await works.addAt('Implement');
    await api.attach(work.id, samples.screenshot);

    await app.openWork(work, 'attachments');

    const { image } = app.work.attachments;
    const width = () => image.evaluate((drawn: HTMLImageElement) => drawn.naturalWidth);
    await expect.poll(width).toBeGreaterThan(0);
  });

  test('a recording plays', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).writes('replay.webm', Buffer.from(ONE_FRAME_OF_VIDEO, 'base64'));
    await agents.of(work).attaches('replay.webm');

    await app.openWork(work, 'attachments');

    const { player } = app.work.attachments;
    const readyState = () => player.evaluate((video: HTMLVideoElement) => video.readyState);
    await expect.poll(readyState).toBeGreaterThan(0);
  });
});

test('another page cannot show the app inside its own', async ({ page, server }) => {
  await page.setContent(`<iframe src="${server.url}/"></iframe>`);

  await expect.poll(() => page.frames()[1]?.url()).toBe('chrome-error://chromewebdata/');
});
