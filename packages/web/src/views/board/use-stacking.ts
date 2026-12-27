import { type RefObject, useLayoutEffect } from 'react';

const STACKED = 'tf-row--stacked';

/**
 * Gives a row's timeline a line of its own when it cannot fit beside the row's text. It is the
 * one place the layout measures: after each drawing, and again when the window changes width.
 */
export function useStacking(row: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const fit = () => {
      const element = row.current;
      const track = element?.querySelector(':scope > .tf-timeline');
      if (!element || !track) return;
      element.classList.remove(STACKED);
      if (track.scrollWidth > track.clientWidth + 1) element.classList.add(STACKED);
    };
    fit();
    window.addEventListener('resize', fit);
    void document.fonts?.ready.then(fit);
    return () => window.removeEventListener('resize', fit);
  });
}
