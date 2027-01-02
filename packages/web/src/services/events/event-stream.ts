import type { ServerEvent, ServerEventType } from '@t-flow/contract';

/** Every kind of event there is: a browser gives the ones that are listened for, and no others. */
const EVENT_TYPES: Record<ServerEventType, true> = {
  work: true,
  removed: true,
  session: true,
  project: true,
  flows: true,
  repositories: true,
  'server-error': true,
};

/** What a reader of the stream hears: that it opened, each event, and that it dropped. */
export interface StreamReader {
  opened(): void;
  heard(event: ServerEvent): void;
  dropped(): void;
}

/**
 * The stream the server keeps open to say what changed: `GET /api/events`. One connection at a
 * time. When it drops it stays closed: the reader decides when to open it again.
 */
export class EventStream {
  private source: EventSource | null = null;

  constructor(private readonly address = '/api/events') {}

  open(reader: StreamReader): void {
    this.close();
    const source = new EventSource(this.address);
    this.source = source;
    source.onopen = () => reader.opened();
    source.onerror = () => {
      // A browser retries by itself, but never says so. Closing it leaves the timing to the app.
      if (this.source !== source) return;
      this.close();
      reader.dropped();
    };
    for (const type of Object.keys(EVENT_TYPES)) {
      source.addEventListener(type, (message: MessageEvent<string>) => {
        // The other place the app takes the server at its word: each event is as the contract says.
        reader.heard({
          id: message.lastEventId,
          type,
          data: JSON.parse(message.data),
        } as ServerEvent);
      });
    }
  }

  close(): void {
    this.source?.close();
    this.source = null;
  }
}
