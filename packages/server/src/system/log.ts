import { inspect } from 'node:util';
import { storyOf } from '../errors/error-story.js';

/** Where the server says what went wrong, when nobody asked: a follow-up that failed, an error nobody caught. */
export abstract class Log {
  /** `work`: the id of the work that this is about, where whoever tells it knows. */
  abstract error(message: string, cause?: unknown, work?: string): void;
}

/** Writes to the terminal the server was started in. */
export class StderrLog extends Log {
  error(message: string, cause?: unknown): void {
    process.stderr.write(cause === undefined ? `${message}\n` : `${message}\n${whole(cause)}\n`);
  }
}

function whole(cause: unknown): string {
  if (cause instanceof Error) return storyOf(cause);
  return typeof cause === 'string' ? cause : inspect(cause);
}
