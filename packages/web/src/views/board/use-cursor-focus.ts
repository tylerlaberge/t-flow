import { type RefObject, useEffect, useRef } from 'react';
import { useStores } from '../../app/app-context';

/**
 * Gives a row's title the focus when the J and K keys move the board's cursor to that row, so
 * Enter opens it. Answers the ref to put on the title's link.
 */
export function useCursorFocus(rowId: string): RefObject<HTMLAnchorElement | null> {
  const { board } = useStores();
  const title = useRef<HTMLAnchorElement>(null);
  const hasCursor = board.cursor === rowId;
  const moves = board.cursorMoves;

  useEffect(() => {
    if (hasCursor && moves > 0) title.current?.focus();
  }, [hasCursor, moves]);

  return title;
}
