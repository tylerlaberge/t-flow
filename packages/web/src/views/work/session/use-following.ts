import { type RefObject, type UIEvent, useLayoutEffect, useRef } from 'react';
import type { SessionStore } from '../../../stores/session/session-store';
import { ReadingPlace } from './reading-place';

/** How near the foot of the log counts as being at its newest line. */
const NEAR = 48;

const isAtFoot = (pane: HTMLElement) =>
  pane.scrollHeight - pane.scrollTop - pane.clientHeight < NEAR;

const goToFoot = (pane: HTMLElement | null) => {
  if (pane) pane.scrollTop = pane.scrollHeight;
};

const sizeOf = (pane: HTMLElement) => ({ width: pane.clientWidth, height: pane.clientHeight });

const isOfSize = (pane: HTMLElement, { width, height }: ReturnType<typeof sizeOf>) =>
  pane.clientWidth === width && pane.clientHeight === height;

/**
 * Keeps the transcript's newest line in view while the store says to follow, and tells the
 * store when the human scrolls away or back. When the pane gets another size it keeps what the human
 * reads where it was. Scrolling is the one thing this view does to the page itself. Answers the ref and
 * the listener to put on the pane that scrolls.
 */
export function useFollowing(
  session: Pick<SessionStore, 'written' | 'following' | 'followCalls' | 'scrolled'>,
): {
  pane: RefObject<HTMLDivElement | null>;
  onScroll: (event: UIEvent<HTMLDivElement>) => void;
} {
  const pane = useRef<HTMLDivElement>(null);
  const place = useRef<ReadingPlace | null>(null);
  /** How large the pane was when it was last looked at. */
  const size = useRef({ width: 0, height: 0 });
  /** Where the pane was scrolled to when it got another size. The human did not do that. */
  const putAt = useRef<number | null>(null);
  const { written, following, followCalls } = session;

  // Read before the new lines are drawn: the browser tells of a scroll a moment after it
  // happens, and a line may be written in that moment.
  const wasAtFoot = pane.current === null || isAtFoot(pane.current);

  // biome-ignore lint/correctness/useExhaustiveDependencies: it runs when a line is written, whatever else changed.
  useLayoutEffect(() => {
    if (following && wasAtFoot) goToFoot(pane.current);
  }, [written]);

  useLayoutEffect(() => {
    if (followCalls > 0) goToFoot(pane.current);
  }, [followCalls]);

  useLayoutEffect(() => {
    const element = pane.current;
    if (!element) return;
    size.current = sizeOf(element);
    const watch = new ResizeObserver(() => {
      const isSame = isOfSize(element, size.current);
      size.current = sizeOf(element);
      // With the pane as it was, it is what is written in it that has grown or shrunk.
      if (isSame) {
        place.current = ReadingPlace.in(element);
        return;
      }
      if (session.following) goToFoot(element);
      else place.current?.scrollTo();
      putAt.current = element.scrollTop;
    });
    watch.observe(element);
    if (element.firstElementChild) watch.observe(element.firstElementChild);
    return () => watch.disconnect();
  }, [session]);

  const onScroll = ({ currentTarget: element }: UIEvent<HTMLDivElement>) => {
    // Told of in the moment that the pane gets another size, with the text in other lines already: the place is
    // the one from before, and the pane is about to be put there.
    if (!isOfSize(element, size.current)) return;
    const isOurs = element.scrollTop === putAt.current;
    putAt.current = null;
    if (isOurs) return;
    place.current = ReadingPlace.in(element);
    session.scrolled(isAtFoot(element));
  };

  return { pane, onScroll };
}
