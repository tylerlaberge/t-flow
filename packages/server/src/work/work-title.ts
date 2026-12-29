import { Refusal } from '../errors/refusal.js';
import { inOneLine } from '../text/in-one-line.js';

/** The most characters of a title that an agent gives: a row of the board has two lines for it. */
export const MOST_OF_A_TITLE = 100;

const LINE_BREAK = /[\n\r\v\f\u0085\u2028\u2029]/;

/**
 * The title an agent gives its work, once it has read what the work is. It read that from whoever wrote
 * it, so nothing is in the title that a line of text cannot hold.
 */
export function titleFromAgent(given: string): string {
  const title = given.trim();
  if (LINE_BREAK.test(title)) {
    throw new Refusal('invalid_input', 'A title is one line: say in it what is to be done.');
  }
  const words = inOneLine(title, Number.POSITIVE_INFINITY);
  if (words === '') throw new Refusal('invalid_input', 'A title says what is to be done.');
  if ([...words].length > MOST_OF_A_TITLE) {
    throw new Refusal(
      'invalid_input',
      `A title has at most ${MOST_OF_A_TITLE} characters, and this has ${[...words].length}.`,
    );
  }
  return words;
}
