import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react';

interface ModalProps {
  /** Called when the human clicks outside the dialog. */
  onDismiss: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

/**
 * The dark sheet a dialog stands on. It keeps the focus inside the dialog while it is open, and
 * gives it back to where it was when the dialog shuts.
 */
export function Modal({ onDismiss, children }: ModalProps) {
  const scrim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const before = document.activeElement;
    const inside = scrim.current;
    if (inside && !inside.contains(document.activeElement)) {
      inside.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    }
    return () => {
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);

  /** Tab goes round inside the dialog instead of out to the page behind it. */
  const keepFocusInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !scrim.current) return;
    const stops = [...scrim.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = stops[0];
    const last = stops.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the sheet is not a control; the keys it hears belong to the dialog on it.
    <div
      className="tf-scrim"
      ref={scrim}
      onKeyDown={keepFocusInside}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      {children}
    </div>
  );
}
