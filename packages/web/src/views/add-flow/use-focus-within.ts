import { type RefObject, useEffect } from 'react';

/** What takes the focus when it has to go somewhere: what the dialog is about now, if it can. */
const NOW = '[data-autofocus]:not([disabled])';

/**
 * Keeps the focus in a dialog whose parts come and go. When the part that had it is gone or shut
 * off, as a button is once it was pressed, the focus goes to what the dialog is about now, or else
 * to the dialog itself. Without it the keys would be lost to the page behind.
 */
export function useFocusWithin(dialog: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const inside = dialog.current;
    const at = document.activeElement;
    if (!inside || (at !== inside && inside.contains(at) && !at?.matches(':disabled'))) return;
    (inside.querySelector<HTMLElement>(NOW) ?? inside).focus();
  });
}
