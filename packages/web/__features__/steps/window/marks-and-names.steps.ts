import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';
import { expectWhollyInView } from './in-view';

// Whether the timeline over a piece of work has the names of its steps under their marks.

/** The timeline of the page, and the name that is written under each of its marks. */
async function timelineOf(world: TFlowWorld) {
  const { page, work } = await world.app();
  const { nodes, steps } = work.timeline;
  return { page, nodes, names: steps.locator('.tf-step__name') };
}

Then(
  'the timeline has a name under each of its {int} marks',
  async (world: TFlowWorld, count: number) => {
    const { nodes, names } = await timelineOf(world);
    await expect(nodes).toHaveCount(count);
    await expect(names).toHaveCount(count);
    for (const name of await names.all()) {
      await expect(name).toBeInViewport({ ratio: 1 });
      await expect(name).toHaveText(/\S/);
    }
  },
);

/** All of these words are in view: neither what they stand in nor the window cuts any of them off. */
Then(
  'the title over it can be read as far as {string}',
  async (world: TFlowWorld, words: string) => {
    const { title } = (await world.app()).work;
    await expect(title).toContainText(words);
    const cutOff = (heading: Element, start: string) => {
      const text = heading.firstChild;
      if (!text?.textContent?.startsWith(start)) return ['the title does not begin so'];
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, start.length);
      const [read, seen] = [range.getBoundingClientRect(), heading.getBoundingClientRect()];
      return read.right <= seen.right && read.bottom <= seen.bottom + 1 ? [] : [start];
    };
    await expect.poll(() => title.evaluate(cutOff, words)).toEqual([]);
  },
);

/** The step in hand, as the head of the page names it. The timeline in it has the name too, out of view. */
async function stepInTheHead(world: TFlowWorld, step: string) {
  const { page, work } = await world.app();
  await expect(work.title).toBeVisible();
  const head = page.getByRole('main').getByRole('group', { name: 'This work' });
  return head.getByText(step, { exact: true }).filter({ visible: true });
}

Then(
  'the head of the page names the step {string}, with none of it cut off',
  async (world: TFlowWorld, step: string) => {
    const named = await stepInTheHead(world, step);
    await expectWhollyInView(named);
    const cutOff = (name: Element) =>
      [name, ...name.querySelectorAll('*')].filter((part) => part.scrollWidth > part.clientWidth)
        .length;
    await expect.poll(() => named.evaluate(cutOff)).toBe(0);
  },
);

Then(
  'the head of the page does not name the step {string}',
  async (world: TFlowWorld, step: string) => {
    await expect(await stepInTheHead(world, step)).toBeHidden();
  },
);

/** The name of a finished step is still there for a screen reader, in letters that have no size. */
Then(
  'the timeline has its {int} marks in view, and no names',
  async (world: TFlowWorld, count: number) => {
    const { nodes, names } = await timelineOf(world);
    await expect(nodes).toHaveCount(count);
    for (const node of await nodes.all()) await expect(node).toBeInViewport({ ratio: 1 });
    const isWritten = (name: Element) =>
      name.checkVisibility() && Number.parseFloat(getComputedStyle(name).fontSize) > 0;
    await expect
      .poll(async () => {
        const all = await names.all();
        const written = await Promise.all(all.map((name) => name.evaluate(isWritten)));
        return written.filter(Boolean).length;
      })
      .toBe(0);
  },
);

Then(
  'the mark of the step {string}, when pointed at, names that step',
  async (world: TFlowWorld, step: string) => {
    const { timeline } = (await world.app()).work;
    const pointedAt = timeline.node(step).locator('xpath=ancestor::*[@title][1]');
    await expect(pointedAt).toHaveAttribute('title', new RegExp(`^${step}\\. `));
  },
);
