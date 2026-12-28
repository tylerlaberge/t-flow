import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { ServerKey } from '../access/server-key.js';
import { Refusal } from '../errors/refusal.js';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { ChangeGuard } from '../repositories/change-guard.js';
import type { HeavyTurns } from './heavy-turns.js';
import { type TurnMessage, TurnRequest } from './turn-message.js';

const Bearer = z.object({
  authorization: z
    .string()
    .startsWith('Bearer ')
    .transform((header) => header.slice(7)),
});

/**
 * `POST /api/heavy-commands`: a heavy command asks for its turn, before it runs. The answer stays
 * open for as long as the command does: when its connection closes, however the command ended,
 * its place is free.
 *
 * The command runs in an agent's shell, and an agent is not given T-Flow's key. So this route asks
 * for one of its own, which opens nothing else.
 */
export class HeavyRoutes extends Routes {
  constructor(
    private readonly turns: HeavyTurns,
    private readonly input: Input,
    private readonly turnKey: ServerKey,
    private readonly changes: Pick<ChangeGuard, 'check'>,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    const onRequest = async (request: FastifyRequest) => this.checkKey(request.headers);

    const config = { about: 'seen-to-by-the-route' } as const;

    app.post('/api/heavy-commands', { onRequest, config }, async (request, reply) => {
      const { work, command } = this.input.read(TurnRequest, request.body);
      // The work is named in what is sent, so it is looked at here.
      await this.changes.check('work', { work, repository: undefined });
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

  private checkKey(headers: unknown): void {
    const shown = Bearer.safeParse(headers);
    if (shown.success && this.turnKey.matches(shown.data.authorization)) return;
    throw new Refusal('no_key', 'Only a heavy command that T-Flow stands in for asks for a turn.');
  }
}
