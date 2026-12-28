import type { FastifyInstance } from 'fastify';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { HeavyTurns } from './heavy-turns.js';
import { type TurnMessage, TurnRequest } from './turn-message.js';

/**
 * `POST /api/heavy-commands`: a heavy command asks for its turn, before it runs. The answer stays
 * open for as long as the command does: when its connection closes, however the command ended,
 * its place is free.
 */
export class HeavyRoutes extends Routes {
  constructor(
    private readonly turns: HeavyTurns,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.post('/api/heavy-commands', (request, reply) => {
      const { work, command } = this.input.read(TurnRequest, request.body);
      // Written by hand from here on, as the stream of events is.
      reply.hijack();
      const response = reply.raw;
      response.writeHead(200, { 'content-type': 'application/x-ndjson' });
      const say = (message: TurnMessage) => response.write(`${JSON.stringify(message)}\n`);
      const turn = this.turns.ask(work, command, () => say({ turn: 'comes' }));
      const { count } = this.turns;
      if (turn.isWaiting && count) {
        say({ turn: 'waits', running: count.running, limit: count.limit });
      }
      response.once('close', () => turn.leave());
    });
  }
}
