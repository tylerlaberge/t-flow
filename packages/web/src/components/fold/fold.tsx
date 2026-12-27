import type { MouseEvent, ReactNode } from 'react';

interface FoldProps {
  isOpen: boolean;
  onToggle: () => void;
  /** The name of the group, as a screen reader hears it. */
  name?: string;
  className?: string;
  summaryClassName?: string;
  /** The one line that is always shown, and opens the rest. */
  summary: ReactNode;
  /** What opens. It is drawn only while open. */
  children?: ReactNode;
}

/**
 * A line that opens to more: a tool call, a thought, what the agent was told. Whether it is
 * open is the store's to say, so that everything can be folded at once.
 */
export function Fold(props: FoldProps) {
  const { isOpen, onToggle, name, className, summaryClassName, summary, children } = props;

  const toggle = (event: MouseEvent) => {
    // The browser would open it by itself, behind the store's back.
    event.preventDefault();
    onToggle();
  };

  return (
    <details className={className} open={isOpen} aria-label={name}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a summary is the control that opens its details. */}
      <summary className={summaryClassName} onClick={toggle}>
        {summary}
      </summary>
      {isOpen && children}
    </details>
  );
}
