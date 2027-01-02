import { Icon } from '../icon/icon';
import { PlainText } from '../plain-text/plain-text';

interface ErrorDetailsProps {
  /** What the error said, and where it came from. `null`: there is nothing to show but what stands above. */
  details: string | null;
  isUnfolded: boolean;
  onToggle: () => void;
  /** Puts the error on the clipboard, with its details, whether they are in view or not. */
  onCopy: () => void;
}

/** What there is beside an error for whoever is to put it right: its details, and a way to take them along. */
export function ErrorDetails({ details, isUnfolded, onToggle, onCopy }: ErrorDetailsProps) {
  return (
    <>
      <div className="tf-wrong__acts">
        {details !== null && (
          <button
            className="tf-btn tf-btn--sm"
            type="button"
            aria-expanded={isUnfolded}
            onClick={onToggle}
          >
            <Icon name={isUnfolded ? 'chevron-down' : 'chevron-right'} size="xs" />
            Details
          </button>
        )}
        <button className="tf-btn tf-btn--sm" type="button" onClick={onCopy}>
          <Icon name="copy" size="sm" />
          Copy
        </button>
      </div>
      {details !== null && isUnfolded && (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and the keys have to reach it for that.
        <section className="tf-wrong__details" aria-label="Details" tabIndex={0}>
          <PlainText text={details} />
        </section>
      )}
    </>
  );
}
