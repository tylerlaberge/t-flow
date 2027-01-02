import { MOST_ERRORS, type ServerError, type ServerErrors } from '@t-flow/contract';
import { KeyEraser } from '../access/key-eraser.js';
import type { Clock } from '../system/clock.js';
import type { IdGenerator } from '../system/id-generator.js';
import { Log } from '../system/log.js';
import { ErrorWords } from './error-words.js';

/**
 * Writes every error to the terminal, whole, and keeps it for the app: the terminal may not be in view. It is
 * the first thing that T-Flow makes, so that what goes wrong as it starts is kept as well.
 *
 * It keeps them in memory alone. A full disk or a broken database is one of the things it has to tell.
 */
export class ErrorLog extends Log {
  /** The newest last. */
  private readonly errors: ServerError[] = [];
  private dropped = 0;
  private readonly listeners = new Set<(error: ServerError) => void>();
  private words = new ErrorWords(KeyEraser.ofNone);

  constructor(
    private readonly terminal: Log,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {
    super();
  }

  /** From here on these keys are in nothing that is kept. To be said before anything is done with a key. */
  keepOut(keys: KeyEraser): void {
    this.words = new ErrorWords(keys);
  }

  error(message: string, cause?: unknown, work?: string): void {
    this.terminal.error(message, cause, work);
    const error: ServerError = {
      id: this.ids.next(),
      at: this.clock.now().toISOString(),
      message: this.words.sentence(message),
      cause: this.words.cause(cause),
      details: this.words.details(cause),
      work: work ?? null,
    };
    this.errors.push(error);
    if (this.errors.length > MOST_ERRORS) {
      this.errors.shift();
      this.dropped += 1;
    }
    for (const tell of this.listeners) this.tell(tell, error);
  }

  get kept(): ServerErrors {
    return { errors: this.errors.toReversed(), dropped: this.dropped };
  }

  /** Tells of each error from now on. Gives back how to stop that. */
  follow(listener: (error: ServerError) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Whoever tells of an error has enough to see to: that one could not hear of it is for the terminal. */
  private tell(listener: (error: ServerError) => void, error: ServerError): void {
    try {
      listener(error);
    } catch (failure) {
      this.terminal.error('The app could not be told of an error.', failure);
    }
  }
}
