import type { ServerEvent } from './types.js';

const WAIT_MS = 5_000;

/**
 * A reader of `GET /api/events`, the server-sent stream the app keeps open. It collects each
 * event as it arrives, so that a test can wait for the one it expects.
 */
export class EventStream {
  private readonly received: ServerEvent[] = [];
  private readonly waiters = new Set<() => void>();

  private constructor(private readonly abort: AbortController) {}

  static async open(url: URL, since?: string): Promise<EventStream> {
    const abort = new AbortController();
    const response = await fetch(url, {
      headers: { accept: 'text/event-stream', ...(since ? { 'last-event-id': since } : {}) },
      signal: abort.signal,
    });
    if (!response.ok || !response.body) {
      throw new Error(`The event stream answered ${response.status}.`);
    }
    const stream = new EventStream(abort);
    void stream.read(response.body);
    return stream;
  }

  /** Every event so far, oldest first. */
  get events(): readonly ServerEvent[] {
    return this.received;
  }

  /** The first event that matches, whether it has arrived yet or not. */
  async next(matches: (event: ServerEvent) => boolean): Promise<ServerEvent> {
    const deadline = Date.now() + WAIT_MS;
    let from = 0;
    while (Date.now() < deadline) {
      const found = this.received.slice(from).find(matches);
      if (found) return found;
      from = this.received.length;
      await this.untilNextEvent(deadline - Date.now());
    }
    throw new Error(
      `No such event in ${WAIT_MS} ms. Received: ${this.received.map((event) => event.type).join(', ') || 'nothing'}`,
    );
  }

  close(): void {
    this.abort.abort();
  }

  private async read(body: ReadableStream<Uint8Array>): Promise<void> {
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      for await (const chunk of body) {
        buffer += decoder.decode(chunk, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';
        for (const frame of frames) this.accept(frame);
      }
    } catch {
      // The stream ends when the test closes it or the server stops.
    }
  }

  private accept(frame: string): void {
    const field = (name: string) =>
      frame
        .split('\n')
        .filter((line) => line.startsWith(`${name}:`))
        .map((line) => line.slice(name.length + 1).trimStart())
        .join('\n');
    const data = field('data');
    if (!data) return;
    this.received.push({
      id: field('id'),
      type: field('event') as ServerEvent['type'],
      data: JSON.parse(data),
    });
    for (const wake of this.waiters) wake();
    this.waiters.clear();
  }

  private untilNextEvent(timeoutMs: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, Math.max(timeoutMs, 0));
      this.waiters.add(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
}
