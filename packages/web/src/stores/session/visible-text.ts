/** A stretch of a text as it is drawn: its own words, or the code point of a hidden character. */
export interface VisiblePart {
  text: string;
  isEscape: boolean;
}

/**
 * The characters that a page draws as nothing, or that change how the ones around them are drawn:
 * controls, those that turn the direction of writing about, those of no width. A line break and a
 * tab do what they seem to do.
 */
const HIDDEN = /(?![\n\t])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/gu;

function codePointOf(character: string): string {
  const code = character.codePointAt(0) ?? 0;
  return `U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * Splits a text that a person decides by, so that nothing in it can hide or pass for something
 * else: each hidden character stands as its code point. A carriage return that only ends a line
 * is left out.
 */
export function visibleParts(text: string): VisiblePart[] {
  const written = text.replaceAll('\r\n', '\n');
  const parts: VisiblePart[] = [];
  let from = 0;
  for (const { 0: character, index } of written.matchAll(HIDDEN)) {
    if (index > from) parts.push({ text: written.slice(from, index), isEscape: false });
    parts.push({ text: codePointOf(character), isEscape: true });
    from = index + character.length;
  }
  if (from < written.length) parts.push({ text: written.slice(from), isEscape: false });
  return parts;
}
