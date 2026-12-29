import { ApiRefusal, ServerUnreachable } from '../../../src/services/api/api-refusal';
import type { StreamReader } from '../../../src/services/events/event-stream';
import { LinkStore } from '../../../src/stores/link/link-store';

/** What T-Flow answers where a request does not show the key. */
const NO_KEY = new ApiRefusal(401, 'no_key', 'T-Flow answers only who has its key.');

/** All that is outside of the app: a T-Flow that lets it in or not, and a clock whose waits end when told. */
class Outside {
  /** Why nothing is answered. `null`: everything is. */
  refuses: Error | null = null;
  /** How often the app tried to hear from T-Flow. */
  tries = 0;
  private reader: StreamReader | null = null;
  private waiting: (() => void) | null = null;
  private tellOfNoKey: () => void = () => {};
  private answerComes: () => void = () => {};

  readonly events = {
    open: (reader: StreamReader) => {
      this.tries += 1;
      this.reader = reader;
      if (this.refuses) reader.dropped();
      else reader.opened();
    },
    close: () => {
      this.reader = null;
    },
  };

  readonly api = {
    whenNoKey: (told: () => void) => {
      this.tellOfNoKey = told;
    },
    health: async () => {
      await new Promise<void>((resolve) => {
        this.answerComes = resolve;
      });
      this.answer();
    },
  };

  readonly clock = {
    now: () => 0,
    after: (_wait: number, run: () => void) => {
      this.waiting = run;
      return () => {
        this.waiting = null;
      };
    },
  };

  readonly address = { host: 'localhost:4317' };
  readonly tab = { markStale: () => {} };

  /** Any request of the app's. That one was refused for want of the key is told, as `Http` tells it. */
  answer(): void {
    if (this.refuses === NO_KEY) this.tellOfNoKey();
    if (this.refuses) throw this.refuses;
  }

  /** What the app asked last is answered now, or found to have nobody who answers. */
  async answers(): Promise<void> {
    this.answerComes();
    await new Promise((resolve) => setImmediate(resolve));
  }

  breaks(): void {
    this.reader?.dropped();
  }

  /** Whether the app waits for its next try. */
  get isWaitedFor(): boolean {
    return this.waiting !== null;
  }

  /** The wait before the next try is over. */
  timePasses(): void {
    const run = this.waiting;
    if (run === null) throw new Error('The app does not wait to try again.');
    this.waiting = null;
    run();
  }
}

/** The link of the app to T-Flow, with no page, and with a T-Flow that a scenario speaks for. */
export class LinkByItself {
  readonly outside = new Outside();
  readonly link = new LinkStore(this.outside, { now: 0 });

  hasNoKey(): void {
    this.outside.refuses = NO_KEY;
  }

  hasNobodyThere(): void {
    this.outside.refuses = new ServerUnreachable();
  }

  isLetIn(): void {
    this.outside.refuses = null;
  }

  open(): void {
    this.link.mount();
  }

  /** Has T-Flow refuse one request, which may be any. */
  isRefused(): void {
    this.hasNoKey();
    try {
      this.outside.answer();
    } catch (error) {
      if (error !== NO_KEY) throw error;
    }
  }
}
