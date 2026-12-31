import { type RefObject, useLayoutEffect } from 'react';
import type { Timeline } from '../../stores/timeline/timeline';

const MARKS_ALONE = 'has-marks';

/**
 * Has the timeline in the header of a piece of work show the marks of its steps without their names, where
 * these would run into one another: in a window too small for them, for which there is no `timeline`, or with
 * too many steps for the width of the header. That is measured after each drawing, and whenever it changes.
 */
export function useMarks(header: RefObject<HTMLElement | null>, timeline: Timeline | null): void {
  useLayoutEffect(() => {
    const element = header.current;
    // The header itself grows and shrinks with what is decided here. What it stands in does not.
    const around = element?.parentElement;
    if (!element || !around) return;
    const fit = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(element);
      const width =
        element.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      element.classList.toggle(MARKS_ALONE, !timeline?.hasRoomForNames(width));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(around);
    return () => watch.disconnect();
  });
}
