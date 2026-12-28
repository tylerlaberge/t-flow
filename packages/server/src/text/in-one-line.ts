const ELLIPSIS = '…';

/**
 * Words that somebody else wrote, fit to be printed in a terminal: in one line, not too long, and
 * without the characters by which a program tells a terminal what to do.
 */
export function inOneLine(text: string, most = 80): string {
  const words = text
    .replaceAll(/\s+/gu, ' ')
    .replaceAll(/[\p{Cc}\p{Cf}]/gu, '')
    .trim();
  const letters = [...words];
  return letters.length <= most ? words : `${letters.slice(0, most - 1).join('')}${ELLIPSIS}`;
}
