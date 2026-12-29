import type { EventStream } from '@t-flow/testing/api/event-stream';
import type { ServerEvent } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { z } from 'zod';

/** What an event tells of a session: a line of it, or the messages that wait to be read. */
const OfASession = z.object({
  work: z.string(),
  entry: z
    .object({
      id: z.string(),
      kind: z.string(),
      text: z.string().optional(),
      state: z.string().optional(),
    })
    .optional(),
  queued: z.array(z.object({ text: z.string() })).optional(),
});

const OfWork = z.looseObject({ id: z.string() });

/** The app as it listens to the server: what it was told, in the order in which it was. */
export class Listening {
  private stream: EventStream | null = null;
  /** The id of the last event that was heard before the link was lost. */
  private lastHeard: string | null = null;

  constructor(private readonly world: TFlowWorld) {}

  /** Opens the stream. It hears what happens from now on. */
  async begin(): Promise<void> {
    await this.open({});
  }

  /** Loses the link, once the app has heard an agent say this. */
  async loseItAfter(said: string): Promise<void> {
    const event = await this.told.next((one) => lineOf(one)?.text === said);
    this.lastHeard = event.id;
    this.told.close();
    this.stream = null;
  }

  /** Opens the stream again, and says what was heard last. */
  async beginAgain(): Promise<void> {
    if (this.lastHeard === null) throw new Error('The app never lost the link.');
    await this.open({ since: this.lastHeard });
  }

  /** The first that it hears of the flows. */
  async ofFlows(): Promise<unknown> {
    return (await this.told.next((event) => event.type === 'flows')).data;
  }

  /** All that it was told of one kind so far. */
  all(type: ServerEvent['type']): unknown[] {
    return this.told.events.filter((event) => event.type === type).map((event) => event.data);
  }

  /** Every time that it was told of a piece of work, with the work as it then stood. */
  ofWork(id: string): unknown[] {
    return this.all('work').filter((data) => OfWork.parse(data).id === id);
  }

  /** Every line that it was told of the session of a piece of work. One that is written anew is told again. */
  linesOf(work: string) {
    return this.ofSession(work).flatMap(({ entry }) => (entry ? [entry] : []));
  }

  /** The messages that wait to be read, by their words, each time that it was told of them. */
  queuesOf(work: string): string[][] {
    return this.ofSession(work).flatMap(({ queued }) =>
      queued ? [queued.map(({ text }) => text)] : [],
    );
  }

  private ofSession(work: string) {
    return this.all('session')
      .map((data) => OfASession.parse(data))
      .filter((told) => told.work === work);
  }

  private get told(): EventStream {
    if (this.stream === null) throw new Error('Nobody listens.');
    return this.stream;
  }

  private async open(options: { since?: string }): Promise<void> {
    const { api } = await this.world.tFlow();
    const stream = await api.events(options);
    await this.world.closing.add(() => stream.close());
    this.stream = stream;
  }
}

function lineOf(event: ServerEvent) {
  return event.type === 'session' ? OfASession.parse(event.data).entry : undefined;
}
