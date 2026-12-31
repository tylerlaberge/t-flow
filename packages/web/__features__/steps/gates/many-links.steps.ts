import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expectWhollyInView } from '../window/in-view';
import { whollyInViewAt } from '../window/widths';
import { FocusedLinks } from './focused-links';

// Links by the dozen on the Handoff tab. "The links of the open tab" are all that are on it: on a step that
// is the human's alone the buttons that open a pull or merge request, at a gate the links over the summary.

const linksOf = async (world: TFlowWorld) => (await world.app()).work.panel.getByRole('link');

const numbers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, at) => first + at);

const addressOf = (number: number) => `https://github.com/quietloop/switchyard/pull/${number}`;

/** A name that starts with the number of the pull request, and is this long. */
const longName = (number: number, length: number) =>
  `${`#${number} ${'Hold the events API to its limit '.repeat(10)}`.slice(0, length - 1)}.`;

/** The title of the handoff is "Plan". */
Given(
  'its agent handed over the summary {string}, with the pull requests {int} to {int} of quietloop\\/switchyard, each under a name of {int} characters',
  async (world: TFlowWorld, summary: string, first: number, last: number, length: number) => {
    const { agents } = await world.tFlow();
    const links = numbers(first, last).map((number) => ({
      label: longName(number, length),
      url: addressOf(number),
    }));
    await agents.of(world.work).handsOver({ title: 'Plan', summary, links });
  },
);

/** The title takes two lines or more, in a window that is narrow. */
Given(
  'its agent handed over a long title, the pull requests {int} to {int} of quietloop\\/switchyard, each under a name of {int} characters, and a summary of {int} paragraphs, the last of them {string}',
  async (
    world: TFlowWorld,
    first: number,
    last: number,
    length: number,
    count: number,
    end: string,
  ) => {
    const { agents } = await world.tFlow();
    const links = numbers(first, last).map((number) => ({
      label: longName(number, length),
      url: addressOf(number),
    }));
    const paragraphs = Array.from({ length: count - 1 }, () => 'A long line of the plan.');
    await agents.of(world.work).handsOver({
      title:
        'Plan: hold the events API to a limit for each key and for each plan, and count the rest',
      summary: [...paragraphs, end].join('\n\n'),
      links,
    });
  },
);

/** So that no scenario asks anything of the real one. */
Given('an empty page stands in for each page of github.com', async (world: TFlowWorld) => {
  const { page } = await world.app();
  await page
    .context()
    .route('https://github.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '' }),
    );
});

// Which ones there are

Then(
  'the step has a button to open each of the pull requests {int} to {int}, and no other link',
  async (world: TFlowWorld, first: number, last: number) => {
    const links = await linksOf(world);
    await expect(links).toHaveText(numbers(first, last).map((number) => `Open PR #${number}`));
    for (const [at, number] of numbers(first, last).entries())
      await expect(links.nth(at)).toHaveAttribute('href', addressOf(number));
  },
);

Then(
  'the handoff has a link to each of the pull requests {int} to {int}, and no other',
  async (world: TFlowWorld, first: number, last: number) => {
    const links = await linksOf(world);
    await expect(links).toHaveCount(numbers(first, last).length);
    for (const [at, number] of numbers(first, last).entries())
      await expect(links.nth(at)).toHaveAttribute('href', addressOf(number));
  },
);

Then(
  'the step has a list called {string}, with {int} links in it',
  async (world: TFlowWorld, name: string, count: number) => {
    const list = (await world.app()).work.panel.getByRole('list', { name, exact: true });
    await expect(list.getByRole('listitem').getByRole('link')).toHaveCount(count);
  },
);

Then('the step has no list, and no link', async (world: TFlowWorld) => {
  const { panel, handoff } = (await world.app()).work;
  await expect(handoff.markAsDone).toBeVisible();
  await expect(panel.getByRole('list')).toHaveCount(0);
  await expect(panel.getByRole('link')).toHaveCount(0);
});

// Where they are

/** Their middles are at one height, to a pixel. */
Then(
  'the links of the open tab stand on one line with the button "Mark as done", to the left of it',
  async (world: TFlowWorld) => {
    const { markAsDone } = (await world.app()).work.handoff;
    await expect(markAsDone).toBeVisible();
    const button = await markAsDone.boundingBox();
    const links = await (await linksOf(world)).all();
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const box = await link.boundingBox();
      if (box === null || button === null) throw new Error('It has no place on the page.');
      expect(Math.abs(box.y + box.height / 2 - (button.y + button.height / 2))).toBeLessThan(1);
      expect(box.x + box.width).toBeLessThanOrEqual(button.x);
    }
  },
);

Then(
  'at the widths {string} each of the {int} links of the open tab is wholly in view',
  async (world: TFlowWorld, widths: string, count: number) => {
    const links = await linksOf(world);
    await expect(links).toHaveCount(count);
    await whollyInViewAt(world, widths, links);
  },
);

Then('the last link of the open tab is wholly in view', async (world: TFlowWorld) => {
  await expectWhollyInView((await linksOf(world)).last());
});

// Getting to them

/** Further than any list in these features is long. */
const TO_THE_END = 10_000;

Given(
  'the human turned/turns the mouse wheel over the links of the open tab, to their end',
  async (world: TFlowWorld) => {
    await (await linksOf(world)).first().hover();
    await (await world.app()).page.mouse.wheel(0, TO_THE_END);
  },
);

When(
  'the human went/goes from the first link of the open tab to the last with the Tab key',
  async (world: TFlowWorld) => {
    const { page } = await world.app();
    const links = await linksOf(world);
    await expect(links).not.toHaveCount(0);
    await world.its(FocusedLinks).goThrough(links, page);
  },
);

Then(
  'each of those {int} links was wholly in view while it had the focus, with the ring around it',
  (world: TFlowWorld, count: number) => {
    const focused = world.its(FocusedLinks);
    expect(focused.cutOff).toEqual([]);
    expect(focused.count).toBe(count);
  },
);

When('the human presses the last link of the open tab', async (world: TFlowWorld) => {
  await (await linksOf(world)).last().click();
});

/** In the only tab there is but the app's, which still shows the work. */
Then(
  '{string} is open in a tab of its own, beside the app',
  async (world: TFlowWorld, address: string) => {
    const { page } = await world.app();
    const others = () =>
      page
        .context()
        .pages()
        .filter((one) => one !== page);
    await expect.poll(() => others().map((one) => one.url())).toEqual([address]);
    await expect(page).toHaveURL(new RegExp(`/work/${world.work.id}(\\?|$)`));
  },
);
