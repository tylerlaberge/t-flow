/** A key going down anywhere on the page. */
export interface KeyPress {
  /** The key as the browser names it: `a`, `?`, `Escape`, `Enter`. */
  key: string;
  /** Command on a Mac, Control elsewhere. */
  withCommand: boolean;
  /** True when the key went into a box the human is writing in. */
  typing: boolean;
}

function isWritingIn(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable
  );
}

/** The keyboard, for shortcuts that work wherever the focus is. */
export class Keyboard {
  /** Hears every key. A listener answers true when it used the key, which keeps it from the page. */
  onPress(listener: (press: KeyPress) => boolean): () => void {
    const hear = (event: KeyboardEvent) => {
      if (event.altKey || event.isComposing) return;
      const used = listener({
        key: event.key,
        withCommand: event.metaKey || event.ctrlKey,
        typing: isWritingIn(event.target),
      });
      if (used) event.preventDefault();
    };
    window.addEventListener('keydown', hear);
    return () => window.removeEventListener('keydown', hear);
  }
}
