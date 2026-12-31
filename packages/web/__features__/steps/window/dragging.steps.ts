import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { When } from 'quickpickle';
import { expect as expectThat } from 'vitest';
import { resize, sizeOf } from './widths';

/** The window has a size for a moment, and then the next one. Nobody waits until the page has settled in it. */
When(
  'the human drags the window from {int} wide to {int} in {int} steps',
  async (world: TFlowWorld, from: number, to: number, steps: number) => {
    const { page } = await world.app();
    const { width, height } = sizeOf(page);
    expectThat(width).toBe(from);
    for (let step = 1; step < steps; step += 1)
      await page.setViewportSize({
        width: Math.round(from + ((to - from) * step) / steps),
        height,
      });
    await resize(page, { width: to, height });
  },
);
