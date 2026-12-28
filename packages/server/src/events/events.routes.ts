import type { ServerEvent } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { EventStream } from './event-stream.js';

const EventsHeaders = z.object({ 'last-event-id': z.string().optional() });

/** How often a comment is sent down a quiet stream, so that nothing between closes it. */
const KEEP_ALIVE_MS = 20_000;

/** `GET /api/events`: the stream of server-sent events the app keeps open. */
export class EventRoutes extends Routes {
  constructor(
    private readonly stream: EventStream,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/events', (request, reply) => {
      const lastSeen = this.input.read(EventsHeaders, request.headers)['last-event-id'];
      // The answer is written by hand from here on: it never ends, which no framework reply does.
      reply.hijack();
      const response = reply.raw;
      response.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
        connection: 'keep-alive',
      });
      response.write(': connected\n\n');
      const stop = this.stream.follow(lastSeen, (event) => response.write(this.frameOf(event)));
      const keepAlive = setInterval(() => response.write(': still here\n\n'), KEEP_ALIVE_MS);
      request.raw.once('close', () => {
        clearInterval(keepAlive);
        stop();
      });
    });
  }

  private frameOf(event: ServerEvent): string {
    return `id: ${event.id}\nevent: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
  }
}
