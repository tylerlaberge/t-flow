import type { Locator } from '@playwright/test';

/** Where one thing that the agent said stands in the session, which scrolls. */
export class TranscriptPlace {
  constructor(private readonly said: Locator) {}

  /** Scrolls the session so that it begins with this. */
  async goThere(): Promise<void> {
    await this.said.evaluate(belowTheTop, true);
    // The page hears of it with the next frame, long before a person could do anything else.
    await this.said.evaluate(() => new Promise((heard) => requestAnimationFrame(heard)));
  }

  /** Whether the first thing to be read in the session is this, or a line of it. */
  async isAtTheTop(): Promise<boolean> {
    const { from, to } = await this.said.evaluate(belowTheTop, false);
    // A finger's breadth under the edge: between two paragraphs there is room.
    return from <= 24 && to >= 24;
  }
}

/**
 * How far under the upper edge of the session this begins and ends, in pixels, once the session is scrolled to
 * it where that is asked for. Runs in the page.
 */
function belowTheTop(said: Element, goesThere: boolean): { from: number; to: number } {
  let pane = said.parentElement;
  while (pane && !['auto', 'scroll'].includes(getComputedStyle(pane).overflowY))
    pane = pane.parentElement;
  if (!pane) throw new Error('The session does not scroll.');
  const edge = pane.getBoundingClientRect().top;
  if (goesThere) pane.scrollTop += said.getBoundingClientRect().top - edge;
  const { top, bottom } = said.getBoundingClientRect();
  return { from: top - edge, to: bottom - edge };
}
