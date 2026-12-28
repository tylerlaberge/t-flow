import multipart from '@fastify/multipart';
import fastify, { type FastifyInstance, type FastifyReply } from 'fastify';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import type { ErrorReplies } from './error-replies.js';
import type { OwnAddress } from './own-address.js';
import type { Routes } from './routes.js';
import { SECURITY_HEADERS } from './security-headers.js';
import type { WebApp } from './web-app.js';

/** The largest file a human may attach. */
const MOST_FILE_BYTES = 1024 * 1024 * 1024;
/** The largest JSON body: room for a long description, or the summary of a handoff. */
const MOST_BODY_BYTES = 16 * 1024 * 1024;

const PortInUse = z.object({ code: z.literal('EADDRINUSE') });
const Listening = z.object({ port: z.number() });
const Addressing = z.object({ host: z.string().optional(), origin: z.string().optional() });

/** The one address T-Flow serves: its API, the stream of events, and the app. */
export class HttpServer {
  private readonly app: FastifyInstance;

  constructor(
    routes: readonly Routes[],
    errors: ErrorReplies,
    webApp: WebApp,
    private readonly ownAddress: OwnAddress,
  ) {
    // Open event streams never end by themselves: closing the server closes them.
    this.app = fastify({
      forceCloseConnections: true,
      bodyLimit: MOST_BODY_BYTES,
      // An address that cannot be read reaches no route, and no hook either.
      frameworkErrors: (error, _request, reply) => {
        this.protect(reply);
        errors.answer(error, reply);
      },
    });
    this.protectEveryAnswer();
    this.letInOnlyThisMachine();
    this.app.register(multipart, { limits: { fileSize: MOST_FILE_BYTES, files: 1 } });
    errors.register(this.app);
    for (const group of routes) group.register(this.app);
    webApp.register(this.app);
  }

  /** Starts listening on this port, or on any free one for port 0. Gives the address it serves. */
  async listen(port: number): Promise<string> {
    try {
      await this.app.listen({ port, host: 'localhost' });
    } catch (error) {
      if (!PortInUse.safeParse(error).success) throw error;
      throw new CannotStart(`Port ${port} is taken. Start T-Flow on another with --port.`);
    }
    return `http://localhost:${Listening.parse(this.app.server.address()).port}`;
  }

  close(): Promise<void> {
    return this.app.close();
  }

  /** Before anything else, so that a refusal carries the headers as well. */
  private protectEveryAnswer(): void {
    this.app.addHook('onRequest', async (_request, reply) => this.protect(reply));
  }

  /**
   * Sets the headers on the response itself, where they also reach an answer that a route writes
   * by hand, as it does a stream. A route that sets one of them for its answer goes before.
   */
  private protect(reply: FastifyReply): void {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.raw.setHeader(name, value);
  }

  /** Every request, to any route, is first asked whether it was meant for this server. */
  private letInOnlyThisMachine(): void {
    this.app.addHook('onRequest', async (request) => {
      const { host, origin } = Addressing.parse(request.headers);
      const port = request.raw.socket.localPort ?? 0;
      if (this.ownAddress.allows({ host, origin, port })) return;
      throw new Refusal(
        'not_this_server',
        'T-Flow answers only requests made to its own address, from this machine.',
      );
    });
  }
}
