import type { ServerKey } from './server-key.js';

/** What is written where a key was. */
const ERASED = '(a key of T-Flow)';

/**
 * Takes T-Flow's keys out of words that it did not write itself: what a program printed as it failed, say,
 * which may have been given the address that the human opens. Whatever is then cut has to be cut after
 * this, or a piece of a key could be left at the end that is not known for one.
 */
export class KeyEraser {
  /** For as long as there is no key. */
  static readonly ofNone = new KeyEraser([]);

  private constructor(private readonly keys: readonly string[]) {}

  /** Erases this key, and the one by which a heavy command asks for its turn. */
  static of(key: ServerKey): KeyEraser {
    return new KeyEraser([key.text, key.forTurns.text]);
  }

  erase(text: string): string {
    return this.keys.reduce((left, key) => left.replaceAll(key, ERASED), text);
  }
}
