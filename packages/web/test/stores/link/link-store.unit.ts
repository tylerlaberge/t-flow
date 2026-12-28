import type { ServerEvent } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { ApiRefusal, ServerUnreachable } from '../../../src/services/api/api-refusal';
import type { StreamReader } from '../../../src/services/events/event-stream';
import { LinkStore } from '../../../src/stores/link/link-store';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const NO_KEY = new ApiRefusal(401, 'no_key', 'T-Flow answers only who has its key.');

/** A server that lets the page in, or not, and a clock whose waits a test ends by hand. */
class Outside {
  /** How the server answers a request. `null`: it does. */
  refuses: Error | null = null;
  streamsOpened = 0;
  private reader: StreamReader | null = null;
  private waiting: (() => void) | null = null;
  private toldOfNoKey: () => void = () => {};

  readonly events = {
    open: (reader: StreamReader) => {
      this.streamsOpened += 1;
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
      this.toldOfNoKey = told;
    },
    health: async () => this.answer(),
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

  /** Any request of the app's: a refusal for want of the key is told, as `Http` does. */
  answer(): void {
    if (this.refuses === NO_KEY) this.toldOfNoKey();
    if (this.refuses) throw this.refuses;
  }

  drops(): void {
    this.reader?.dropped();
  }

  says(event: ServerEvent): void {
    this.reader?.heard(event);
  }

  get isWaitedFor(): boolean {
    return this.waiting !== null;
  }

  /** The wait before the next try is over. */
  timePasses(): void {
    const run = this.waiting;
    this.waiting = null;
    run?.();
  }
}

function open(refuses: Error | null) {
  const outside = new Outside();
  outside.refuses = refuses;
  const link = new LinkStore(outside, { now: 0 });
  link.mount();
  return { outside, link };
}

describe('a page that opens without the key', () => {
  test('is not called lost before the server has said why it does not answer', async () => {
    const { link } = open(NO_KEY);
    expect(link.isLost).toBe(false);

    await settle();

    expect(link.hasNoKey).toBe(true);
    expect(link.isLost).toBe(false);
    expect(link.canAct).toBe(false);
  });

  test('links up by itself once the browser has the key', async () => {
    const { outside, link } = open(NO_KEY);
    await settle();
    outside.refuses = null;

    outside.timePasses();

    expect(link.word).toBe('LINKED');
    expect(outside.isWaitedFor).toBe(false);
  });

  test('goes on having none for as long as the server says so', async () => {
    const { outside, link } = open(NO_KEY);
    await settle();

    outside.timePasses();
    expect(link.hasNoKey).toBe(true);
    await settle();

    expect(link.hasNoKey).toBe(true);
    expect(outside.streamsOpened).toBe(2);
    expect(outside.isWaitedFor).toBe(true);
  });
});

describe('a page that opens with no server there', () => {
  test('is lost, not without a key', async () => {
    const { link } = open(new ServerUnreachable());

    await settle();

    expect(link.isLost).toBe(true);
    expect(link.hasNoKey).toBe(false);
  });
});

describe('a page that was linked', () => {
  test('is lost at once when the stream drops', () => {
    const { outside, link } = open(null);

    outside.drops();

    expect(link.isLost).toBe(true);
  });

  test('has no key as soon as any request is refused for want of it', () => {
    const { outside, link } = open(null);
    outside.refuses = NO_KEY;

    expect(() => outside.answer()).toThrow(ApiRefusal);

    expect(link.hasNoKey).toBe(true);
    expect(outside.isWaitedFor).toBe(true);
  });
});
