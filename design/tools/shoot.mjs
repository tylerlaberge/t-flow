// Screenshots of the mockup, for looking at.
//
//   node design/tools/shoot.mjs            every shot
//   node design/tools/shoot.mjs board work only the shots whose name contains one of the words
//
// Needs Playwright with its Chromium. If it is not installed beside this file, point
// TFLOW_PLAYWRIGHT at a copy: TFLOW_PLAYWRIGHT=/path/to/node_modules/playwright/index.mjs
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mockup = resolve(here, '../mockup');
const out = resolve(here, '../screenshots');
const { chromium } = await import(process.env.TFLOW_PLAYWRIGHT ?? 'playwright');

const W = { xl: 1440, lg: 1280, md: 1000, sm: 800, xs: 600, phone: 390 };
const LOW = 480;
// name, page (with query and hash), width, and optionally: height, clicks to make first, an element to scroll to
const SHOTS = [
  { name: '01-board-1440', page: 'index.html', w: W.xl },
  { name: '01-board-1280', page: 'index.html', w: W.lg },
  { name: '01-board-1000', page: 'index.html', w: W.md, h: 1100 },
  { name: '01-board-attention-1440', page: 'index.html#attn', w: W.xl },
  { name: '02-session-1440', page: 'work.html?w=431', w: W.xl },
  { name: '02-session-1440x1200', page: 'work.html?w=431', w: W.xl, h: 1200 },
  { name: '02-session-1280', page: 'work.html?w=431', w: W.lg },
  { name: '02-session-1000', page: 'work.html?w=431', w: W.md },
  { name: '03-gate-plan-1440', page: 'work.html?w=412', w: W.xl },
  { name: '03-gate-plan-request-changes-1440', page: 'work.html?w=412&decide=changes', w: W.xl },
  { name: '03-gate-plan-1280', page: 'work.html?w=412', w: W.lg },
  { name: '03-gate-tests-1440', page: 'work.html?w=398', w: W.xl },
  { name: '03-gate-tests-diff-1440', page: 'work.html?w=398', w: W.xl, scrollTo: '[data-work="398"] .tf-filelist .tf-tool__more' },
  { name: '03-gate-tests-approved-1440', page: 'work.html?w=398&decide=approved', w: W.xl },
  { name: '03-gate-tests-1000', page: 'work.html?w=398', w: W.md },
  { name: '04-add-work-1440', page: 'index.html#add', w: W.xl, h: 1040 },
  { name: '05-attachments-1440', page: 'work.html?w=431&tab=attachments', w: W.xl },
  { name: '05-history-1440', page: 'work.html?w=431&tab=history', w: W.xl },
  { name: '06-empty-1440', page: 'index.html?state=empty', w: W.xl },
  { name: '06-offline-1440', page: 'index.html?state=offline', w: W.xl },
  { name: '06-restored-1440', page: 'index.html?state=restored', w: W.xl, h: 960 },
  { name: '07-flows-1440', page: 'flows.html', w: W.xl, h: 1500 },
  { name: '07-flows-1000', page: 'flows.html', w: W.md, h: 1100 },
  { name: '08-question-1440', page: 'work.html?w=440', w: W.xl },
  { name: '09-specimen-1440', page: 'specimen.html', w: W.xl, full: true },
  { name: '10-small-board-800', page: 'index.html', w: W.sm },
  { name: '10-small-board-600', page: 'index.html', w: W.xs },
  { name: '10-small-board-390', page: 'index.html', w: W.phone, h: 800 },
  { name: '10-small-board-attention-390', page: 'index.html#attn', w: W.phone, h: 800 },
  { name: '10-small-session-800', page: 'work.html?w=431', w: W.sm },
  { name: '10-small-session-390', page: 'work.html?w=431', w: W.phone, h: 800 },
  { name: '10-small-session-low-1280', page: 'work.html?w=431', w: W.lg, h: LOW },
  { name: '10-small-gate-800', page: 'work.html?w=412', w: W.sm },
  { name: '10-small-gate-390', page: 'work.html?w=412', w: W.phone, h: 800 },
  { name: '10-small-gate-low-1280', page: 'work.html?w=412', w: W.lg, h: LOW },
  { name: '10-small-gate-low-390', page: 'work.html?w=412', w: W.phone, h: LOW },
  { name: '10-small-question-390', page: 'work.html?w=440', w: W.phone, h: 800 },
  { name: '10-small-add-work-390', page: 'index.html#add', w: W.phone, h: 800 },
  { name: '10-small-flows-390', page: 'flows.html', w: W.phone, h: 800 },
];

const wanted = process.argv.slice(2);
const shots = wanted.length ? SHOTS.filter((s) => wanted.some((word) => s.name.includes(word))) : SHOTS;

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
for (const shot of shots) {
  const context = await browser.newContext({
    viewport: { width: shot.w, height: shot.h ?? 900 },
    deviceScaleFactor: shot.scale ?? 1,
    reducedMotion: 'reduce', // so a spinner is caught at rest, not mid-turn
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('requestfailed', (request) => errors.push(`failed: ${request.url()}`));
  await page.goto(`${pathToFileURL(resolve(mockup, shot.page.split(/[?#]/)[0])).href}${shot.page.replace(/^[^?#]*/, '')}`);
  await page.evaluate(() => document.fonts.ready);
  for (const selector of shot.clicks ?? []) await page.click(selector);
  if (shot.scrollTo) await page.locator(shot.scrollTo).scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  if (shot.full) {
    // The app never scrolls as a page, so a full shot lets its one scrolling pane grow.
    await page.addStyleTag({ content: 'body{overflow:visible!important}.tf-app{height:auto!important;min-height:100vh}' });
  }
  await page.screenshot({ path: resolve(out, `${shot.name}.png`), fullPage: Boolean(shot.full) });
  if (shot.full) {
    // A page this tall is hard to read in one image, so it is also cut into parts.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const slice = 1300;
    for (let top = 0, part = 1; top < height; top += slice, part++) {
      await page.screenshot({
        path: resolve(out, `${shot.name}-part${part}.png`),
        fullPage: true,
        clip: { x: 0, y: top, width: shot.w, height: Math.min(slice, height - top) },
      });
    }
  }
  console.log(`${errors.length ? 'ERRORS' : 'ok'}  ${shot.name}${errors.length ? `\n  ${errors.join('\n  ')}` : ''}`);
  await context.close();
}
await browser.close();
