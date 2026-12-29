/**
 * A text as a scenario writes it, with the characters that nobody could see there written by their
 * number: `One{U+2028}Two`.
 */
export function asWritten(text: string): string {
  return text.replaceAll(/\{U\+([0-9A-F]{4,6})\}/g, (_, number: string) =>
    String.fromCodePoint(Number.parseInt(number, 16)),
  );
}
