import type { Locator, Page } from '@playwright/test';
import { isCovered } from '../window/in-view';

/** How far the ring of this design reaches around what has the focus, in pixels. */
const RING = 4;

/** The links that the human went through with the Tab key: whether each could be seen meanwhile. */
export class FocusedLinks {
  /** Those that had the focus, in their order. */
  count = 0;
  /** The names of those that were cut off or covered, that had no ring, or had a part of it cut off. */
  readonly cutOff: string[] = [];

  /** Puts the focus on the first, and goes on with the Tab key until the last has it. */
  async goThrough(links: Locator, page: Page): Promise<void> {
    const all = await links.all();
    await links.first().focus();
    for (const [at, link] of all.entries()) {
      if (at > 0) await page.keyboard.press('Tab');
      if (!(await link.evaluate((one) => one === document.activeElement)))
        throw new Error(`The Tab key did not come to link ${at + 1} of ${all.length}.`);
      this.count += 1;
      const isSeen =
        (await link.evaluate(isSeenWithItsRing, RING)) && !(await link.evaluate(isCovered));
      if (!isSeen) this.cutOff.push(await link.innerText());
    }
  }
}

/**
 * Whether it has a ring, and is with it in the window and in everything around it that cuts off what goes
 * beyond. A ring is a shadow in this design, and an outline too for who has the system draw its own colors.
 * Runs in the page.
 */
function isSeenWithItsRing(link: Element, ring: number): boolean {
  const { boxShadow, outlineStyle } = getComputedStyle(link);
  if (boxShadow === 'none' || outlineStyle === 'none') return false;
  const { left, top, right, bottom } = link.getBoundingClientRect();
  const isIn = (box: { left: number; top: number; right: number; bottom: number }) =>
    left - ring >= box.left - 0.5 &&
    top - ring >= box.top - 0.5 &&
    right + ring <= box.right + 0.5 &&
    bottom + ring <= box.bottom + 0.5;
  for (let around = link.parentElement; around; around = around.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(around);
    const cuts = overflowX !== 'visible' || overflowY !== 'visible';
    if (cuts && !isIn(around.getBoundingClientRect())) return false;
  }
  return isIn({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight });
}
