import { visibleParts } from '../../stores/session/visible-text';

/**
 * A text a person decides by, drawn exactly as it is written: on its own lines, and with every
 * character that would hide or turn the text around shown by its code point.
 */
export function PlainText({ text }: { text: string }) {
  return (
    <span className="tf-plain">
      {visibleParts(text).map((part, place) =>
        part.isEscape ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: a part of a text is nothing but its place.
          <span key={place} className="tf-plain__escape" title="A character that is not seen">
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </span>
  );
}
