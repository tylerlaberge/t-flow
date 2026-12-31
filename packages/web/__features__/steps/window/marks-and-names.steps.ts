import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';

// Whether the timeline over a piece of work has the names of its steps under their marks.

/** The timeline of the page, and the name that is written under each of its marks. */
async function timelineOf(world: TFlowWorld) {
  const { page, work } = await world.app();
  const { nodes, steps } = work.timeline;
  return { page, nodes, names: steps.locator('.tf-step__name') };
}

Then(
  'the timeline has the name of each of its {int} steps written out',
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
