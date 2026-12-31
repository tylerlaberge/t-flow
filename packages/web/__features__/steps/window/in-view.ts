import { expect, type Locator } from '@playwright/test';

/**
 * That something is wholly in view without scrolling for it: no part of it is cut off by the window or by
 * what it is in, and nothing lies over it, as the decision does over a handoff that scrolls behind it.
 */
export async function expectWhollyInView(part: Locator, where?: string): Promise<void> {
  await expect(part, where).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() => part.evaluate(isCovered), { message: `${where ?? 'it'} is covered` })
    .toBe(false);
}

/** All of it is in the window, with nothing over it, and nobody scrolled for it. */
export async function isWhollyInView(part: Locator): Promise<boolean> {
  if (!(await part.isVisible()) || (await part.evaluate(isCovered))) return false;
  return part.evaluate((one) => {
    const { left, top, right, bottom } = one.getBoundingClientRect();
    return left >= 0 && top >= 0 && right <= innerWidth + 0.5 && bottom <= innerHeight + 0.5;
  });
}

/**
 * Whether something else lies over the middle of it or of one of its edges. Its corners do not count, since
 * this design cuts some off. Runs in the page.
 */
export function isCovered(part: Element): boolean {
  const { left, top, right, bottom } = part.getBoundingClientRect();
  const [x, y] = [(left + right) / 2, (top + bottom) / 2];
  const points: [number, number][] = [
    [x, y],
    [x, top + 1],
    [x, bottom - 1],
    [left + 1, y],
    [right - 1, y],
  ];
  return points.some(([atX, atY]) => {
    const there = document.elementFromPoint(atX, atY);
    return there !== null && !part.contains(there) && !there.contains(part);
  });
}
