import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expectWhollyInView } from './in-view';
import { TranscriptPlace } from './transcript-place';
import { resize, sizeOf } from './widths';

// The page of a piece of work in a window that is narrow, or that the human makes wider or narrower: which of
// the session and the tabs beside it is to be seen, and what stays as it was.

const partsOf = async (world: TFlowWorld) => {
  const { session, panel } = (await world.app()).work;
  return { session, panel };
};

/** The window keeps its height. */
Given('the human made/makes the window {int} wide', async (world: TFlowWorld, width: number) => {
  const { page } = await world.app();
  await resize(page, { ...sizeOf(page), width });
});

Given(
  'the human made/makes the window {int} wide and {int} high',
  async (world: TFlowWorld, width: number, height: number) => {
    await resize((await world.app()).page, { width, height });
  },
);

// Which one is to be seen

/** All of them, in their order. */
Then(
  'the page of the work has these tabs, from the left:',
  async (world: TFlowWorld, table: DataTable) => {
    const { page } = await world.app();
    const tabs = page.getByRole('region', { name: 'About this work' }).getByRole('tab');
    await expect(tabs).toHaveText(
      table
        .raw()
        .flat()
        .map((name) => new RegExp(`^${name}( \\d+)?$`)),
    );
  },
);

Then('the session is to be seen, and nothing of the other tabs', async (world: TFlowWorld) => {
  const { session, panel } = await partsOf(world);
  await expect(session.log).toBeInViewport();
  await expect(panel).toBeHidden();
});

Then('the open tab is to be seen, and nothing of the session', async (world: TFlowWorld) => {
  const { session, panel } = await partsOf(world);
  await expect(panel).toBeInViewport();
  await expect(session.log).toBeHidden();
  await expect(session.composer).toBeHidden();
});

// The box to write to the agent

Then('the cursor is in the box to write to the agent', async (world: TFlowWorld) => {
  await expect((await partsOf(world)).session.composer).toBeFocused();
});

Then('the box to write to the agent is wholly in view', async (world: TFlowWorld) => {
  await expectWhollyInView((await partsOf(world)).session.composer);
});

/** None of its lines is scrolled away. */
Then('the box to write to the agent shows all that is in it', async (world: TFlowWorld) => {
  const { composer } = (await partsOf(world)).session;
  await expectWhollyInView(composer);
  await expect
    .poll(() => composer.evaluate((box) => box.scrollHeight - box.clientHeight))
    .toBeLessThanOrEqual(1);
});

// The place in the session

/** `Paragraph 1 of 40.`, `Paragraph 2 of 40.` and so on, each with a text of several lines after that. */
Given(
  'its agent said {int} long paragraphs, from {string} to {string}',
  async (world: TFlowWorld, count: number, first: string, last: string) => {
    expect([first, last]).toEqual([`Paragraph 1 of ${count}.`, `Paragraph ${count} of ${count}.`]);
    const { agents } = await world.tFlow();
    const words =
      'The guard reads the key of the request and counts it against the limit of its plan. ';
    for (let at = 1; at <= count; at += 1)
      await agents.of(world.work).says(`Paragraph ${at} of ${count}. ${words.repeat(4).trim()}`);
  },
);

When(
  'the human scrolls up until {string} is at the top of the session',
  async (world: TFlowWorld, text: string) => {
    const { session } = await partsOf(world);
    const place = new TranscriptPlace(session.said(text));
    await place.goThere();
    await expect.poll(() => place.isAtTheTop()).toBe(true);
  },
);

Then('{string} is at the top of the session', async (world: TFlowWorld, text: string) => {
  const { session } = await partsOf(world);
  await expect(session.log).toBeInViewport();
  await expect.poll(() => new TranscriptPlace(session.said(text)).isAtTheTop()).toBe(true);
});
