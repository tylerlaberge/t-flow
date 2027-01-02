import { type RefObject, useLayoutEffect, useRef } from 'react';

const STACKED = 'tf-row--stacked';

/**
 * Gives a row's timeline a line of its own when it cannot fit beside the row's text. It is the
 * one place the layout measures: after each drawing, and again when the window changes width.
 *
 * The clock draws every row each second. A row that only its timeline can make fit or not says
 * what `shape` that has, and is measured after a drawing only when that is another.
 */
export function useStacking(row: RefObject<HTMLElement | null>, shape?: string): void {
  const measured = useRef<string>(undefined);

  useLayoutEffect(() => {
    if (shape !== undefined && shape === measured.current) return;
    measured.current = shape;
    fit(row.current);
  });

  useLayoutEffect(() => {
    const fitAgain = () => fit(row.current);
    window.addEventListener('resize', fitAgain);
    void document.fonts?.ready.then(fitAgain);
    return () => window.removeEventListener('resize', fitAgain);
  }, [row]);
}

function fit(row: HTMLElement | null): void {
  const track = row?.querySelector(':scope > .tf-timeline');
  if (!row || !track) return;
  row.classList.remove(STACKED);
  if (track.scrollWidth > track.clientWidth + 1) row.classList.add(STACKED);
}
