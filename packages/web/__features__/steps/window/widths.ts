import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/**
 * Whether something is wholly in view in a window of each of these widths: `960, 1280`. The window keeps its
 * height. Nothing is scrolled for it, and a part that is cut off by what it is in counts as out of view.
 */
export async function whollyInViewAt(
  world: TFlowWorld,
  widths: string,
  parts: Locator,
): Promise<void> {
  const { page } = await world.app();
  const height = page.viewportSize()?.height;
  if (height === undefined) throw new Error('The window has no size.');
  for (const width of widths.split(', ').map(Number)) {
    await page.setViewportSize({ width, height });
    // The panes slide to the width that they have from now on: only then is anything where it stays.
    await page.evaluate(() =>
      Promise.allSettled(
        document
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition)
          .map((animation) => animation.finished),
      ),
    );
    await expect(parts).not.toHaveCount(0);
    for (const part of await parts.all())
      await expect(part, `in a window ${width} wide`).toBeInViewport({ ratio: 1 });
  }
}
