import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';

// How the app fits its window, and whether it moves. How wide the window is, a scenario says before the app
// opens.

/** Where something is on the page, once it is there. */
async function placeOf(part: Locator) {
  await expect(part).toBeVisible();
  const box = await part.boundingBox();
  if (box === null) throw new Error('It has no place on the page.');
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

// On the board

Then(
  'the timeline of the row {string} is under the title and the button {string}',
  async (world: TFlowWorld, title: string, button: string) => {
    const row = (await world.app()).board.row(title);
    const timeline = await placeOf(row.timeline.all);
    for (const part of [row.title, row.open(button)]) {
      expect((await placeOf(part)).bottom).toBeLessThanOrEqual(timeline.y);
    }
  },
);

/** Of the one row there is on the board. */
Then('all {int} steps of that timeline are in view', async (world: TFlowWorld, count: number) => {
  const { nodes } = (await world.app()).board.row((await world.workNow()).title).timeline;
  await expect(nodes).toHaveCount(count);
  for (const node of await nodes.all()) await expect(node).toBeInViewport({ ratio: 1 });
});

Then(
  'the button {string} of the row {string} is in view',
  async (world: TFlowWorld, button: string, title: string) => {
    const { board } = await world.app();
    await expect(board.row(title).open(button)).toBeInViewport({ ratio: 1 });
  },
);

// On the page of the work

Then('the session is in view, and the open tab to the right of it', async (world: TFlowWorld) => {
  const { session, panel } = (await world.app()).work;
  await expect(session.log).toBeInViewport();
  await expect(panel).toBeInViewport();
  const [left, right] = [await placeOf(session.log), await placeOf(panel)];
  expect(left.right).toBeLessThanOrEqual(right.x);
  expect(right.y).toBeLessThan(left.bottom);
  expect(left.y).toBeLessThan(right.bottom);
});

Then('the button "Approve" under the handoff is in view', async (world: TFlowWorld) => {
  await expect((await world.app()).work.handoff.approve).toBeInViewport({ ratio: 1 });
});

Then('the list of all work is not to be seen', async (world: TFlowWorld) => {
  await expect((await world.app()).work.rail).toBeHidden();
});

// What moves

Given('the human has asked their system for less motion', async (world: TFlowWorld) => {
  await (await world.app()).page.emulateMedia({ reducedMotion: 'reduce' });
});

const movingOn = async (world: TFlowWorld) => {
  const { page } = await world.app();
  return page.evaluate(
    () => document.getAnimations().filter((animation) => animation.playState === 'running').length,
  );
};

Then('nothing on the page moves by itself', async (world: TFlowWorld) => {
  expect(await movingOn(world)).toBe(0);
});

Then('something on the page moves by itself', async (world: TFlowWorld) => {
  await expect.poll(() => movingOn(world)).toBeGreaterThan(0);
});
