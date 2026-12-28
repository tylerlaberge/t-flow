import { type RefObject, type UIEvent, useLayoutEffect, useRef } from 'react';
import type { SessionStore } from '../../../stores/session/session-store';

/** How near the foot of the log counts as being at its newest line. */
const NEAR = 48;

const isAtFoot = (pane: HTMLElement) =>
  pane.scrollHeight - pane.scrollTop - pane.clientHeight < NEAR;

const goToFoot = (pane: HTMLElement | null) => {
  if (pane) pane.scrollTop = pane.scrollHeight;
};

/**
 * Keeps the transcript's newest line in view while the store says to follow, and tells the
 * store when the human scrolls away or back. Scrolling is the one thing this view does to the
 * page itself. Answers the ref and the listener to put on the pane that scrolls.
 */
export function useFollowing(
  session: Pick<SessionStore, 'written' | 'following' | 'followCalls' | 'scrolled'>,
): {
  pane: RefObject<HTMLDivElement | null>;
  onScroll: (event: UIEvent<HTMLDivElement>) => void;
} {
  const pane = useRef<HTMLDivElement>(null);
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

  const onScroll = (event: UIEvent<HTMLDivElement>) =>
    session.scrolled(isAtFoot(event.currentTarget));

  return { pane, onScroll };
}
