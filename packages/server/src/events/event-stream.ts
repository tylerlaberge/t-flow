import type { ServerEvent } from '@t-flow/contract';
import type { IdGenerator } from '../system/id-generator.js';

/** An event before it has its id: what happened, for the stream to number. */
export type Happening = ServerEvent extends infer Event
  ? Event extends unknown
    ? Omit<Event, 'id'>
    : never
  : never;

/** How many past events are kept for a reader that was away. */
const KEPT = 2_000;

/**
 * Everything that changes, as a stream the app follows. A reader that was away says the last
 * event it saw and first gets what it missed. Ids name the server that gave them, so a reader
 * of an earlier server is replayed nothing: after a restart the app reads everything anew.
 */
export class EventStream {
  /** Names this server among those that have served the repository. */
  private readonly server: string;
  private count = 0;
  private readonly recent: { number: number; event: ServerEvent }[] = [];
  private readonly readers = new Set<(event: ServerEvent) => void>();

  constructor(ids: IdGenerator) {
    this.server = ids.next();
  }

  publish(happening: Happening): void {
    this.count += 1;
    const event: ServerEvent = { ...happening, id: `${this.server}-${this.count}` };
    this.recent.push({ number: this.count, event });
    if (this.recent.length > KEPT) this.recent.shift();
    for (const read of this.readers) read(event);
  }

  /**
   * Starts a reader: it gets what it missed after `lastSeen`, then each event as it happens.
   * Gives back how to stop it.
   */
  follow(lastSeen: string | undefined, read: (event: ServerEvent) => void): () => void {
    for (const event of this.missedSince(lastSeen)) read(event);
    this.readers.add(read);
    return () => this.readers.delete(read);
  }

  private missedSince(lastSeen: string | undefined): ServerEvent[] {
    const [server, number] = lastSeen?.split('-') ?? [];
    if (server !== this.server || !number || !/^\d+$/.test(number)) return [];
    return this.recent.filter((kept) => kept.number > Number(number)).map((kept) => kept.event);
  }
}
