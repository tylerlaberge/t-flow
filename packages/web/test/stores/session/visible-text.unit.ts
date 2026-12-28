import { describe, expect, test } from 'vitest';
import { visibleParts } from '../../../src/stores/session/visible-text';

/** A text as it is drawn, with each escape in brackets. */
const drawn = (text: string) =>
  visibleParts(text)
    .map((part) => (part.isEscape ? `[${part.text}]` : part.text))
    .join('');

describe('a text a person must be able to trust', () => {
  test('is drawn as it is, line breaks, tabs and other scripts too', () => {
    const text = 'npm test\n\tcurl -s https://elsewhere.example  # café, тест, 試験, 🚀';

    expect(visibleParts(text)).toEqual([{ text, isEscape: false }]);
    expect(visibleParts('')).toEqual([]);
  });

  test.each([
    ['a right-to-left override', '\u202e', 'U+202E'],
    ['an isolate', '\u2066', 'U+2066'],
    ['a right-to-left mark', '\u200f', 'U+200F'],
    ['a zero-width space', '\u200b', 'U+200B'],
    ['a zero-width joiner', '\u200d', 'U+200D'],
    ['a byte order mark', '\ufeff', 'U+FEFF'],
    ['a soft hyphen', '\u00ad', 'U+00AD'],
    ['a Hangul filler, which is a letter with nothing to see', '\u3164', 'U+3164'],
    ['a line separator, which breaks no line on a page', '\u2028', 'U+2028'],
    ['an escape, which starts a terminal’s own commands', '\u001b', 'U+001B'],
    ['a backspace', '\b', 'U+0008'],
    ['a next line', '\u0085', 'U+0085'],
    ['a tag character, beyond the first plane', '\u{e0041}', 'U+E0041'],
  ])('shows %s by its code point', (_name, character, codePoint) => {
    expect(drawn(`rm ${character}x`)).toBe(`rm [${codePoint}]x`);
  });

  test('shows a carriage return, unless it only ends a line', () => {
    expect(drawn('curl evil\rnpm test')).toBe('curl evil[U+000D]npm test');
    expect(drawn('npm test\r\nnpm run build')).toBe('npm test\nnpm run build');
  });

  test('shows each of several', () => {
    expect(drawn('\u202ea\u200b\u200bb')).toBe('[U+202E]a[U+200B][U+200B]b');
  });
});
