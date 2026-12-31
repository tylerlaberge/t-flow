import { expect, type Locator, type Page } from '@playwright/test';
import type { WindowSize } from '@t-flow/testing/features/shared-browser';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { expectWhollyInView } from './in-view';

/** The size that the window of the app has now. */
export function sizeOf(page: Page): WindowSize {
  const size = page.viewportSize();
  if (size === null) throw new Error('The window has no size.');
  return size;
}

/** Gives the window another size, and waits until everything on the page is where it stays. */
export async function resize(page: Page, size: WindowSize): Promise<void> {
  await page.setViewportSize(size);
  await page.evaluate(async () => {
    // The app hears of the new size and draws itself anew before the second of these frames.
    for (let frame = 0; frame < 2; frame += 1)
      await new Promise((drawn) => requestAnimationFrame(drawn));
    // The panes slide to the width that they have from now on.
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition)
        .map((animation) => animation.finished),
    );
  });
}

/**
 * Whether something is wholly in view in a window of each of these widths: `960, 1280`. The window keeps its
 * height.
 */
export async function whollyInViewAt(
  world: TFlowWorld,
  widths: string,
  parts: Locator,
): Promise<void> {
  const { page } = await world.app();
  const { height } = sizeOf(page);
  for (const width of widths.split(', ').map(Number)) {
    await resize(page, { width, height });
    await expect(parts).not.toHaveCount(0);
    for (const part of await parts.all())
      await expectWhollyInView(part, `in a window ${width} wide`);
  }
}
