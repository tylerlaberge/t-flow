import { inspect } from 'node:util';
import type { KeyEraser } from '../access/key-eraser.js';
import { storyOf } from './error-story.js';

/** A cause is read where the human asked for something. git or a hook may print pages. */
const MOST_OF_A_CAUSE = 2_000;
const MOST_OF_THE_DETAILS = 20_000;

/**
 * An error in words for the app: why, and all that is known of where it came from. It is no longer than can
 * be read, and no key of T-Flow is in it.
 */
export class ErrorWords {
  constructor(private readonly keys: KeyEraser) {}

  /** A sentence of T-Flow's own, which may repeat what somebody else wrote. */
  sentence(text: string): string {
    return this.fit(text, MOST_OF_A_CAUSE);
  }

  /** What the error says. `null`: there is none. */
  cause(error: unknown): string | null {
    if (error === undefined || error === null) return null;
    return this.fit(saidBy(error), MOST_OF_A_CAUSE);
  }

  /** What the error says, and where it came from. `null`: that is known only of a real error. */
  details(error: unknown): string | null {
    return error instanceof Error ? this.fit(storyOf(error), MOST_OF_THE_DETAILS) : null;
  }

  /** The keys go first: a piece of one that was cut is not known for what it is. */
  private fit(text: string, most: number): string {
    const safe = this.keys.erase(text);
    if (safe.length <= most) return safe;
    return `${safe.slice(0, most)}\n… (${safe.length - most} more characters)`;
  }
}

function saidBy(error: unknown): string {
  if (error instanceof Error) return error.message || error.name;
  return typeof error === 'string' ? error : inspect(error);
}
