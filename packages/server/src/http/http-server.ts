import multipart from '@fastify/multipart';
import fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { KeyGuard } from '../access/key-guard.js';
import { CannotStart } from '../errors/cannot-start.js';
import { Refusal } from '../errors/refusal.js';
import type { Trust } from '../trust/trust.js';
import type { ErrorReplies } from './error-replies.js';
import type { OwnAddress } from './own-address.js';
import type { Routes } from './routes.js';
import { SECURITY_HEADERS } from './security-headers.js';
import { WebApp } from './web-app.js';

/** The largest file a human may attach. */
const MOST_FILE_BYTES = 1024 * 1024 * 1024;
/** The largest JSON body: room for a long description, or the summary of a handoff. */
const MOST_BODY_BYTES = 16 * 1024 * 1024;

const PortInUse = z.object({ code: z.literal('EADDRINUSE') });
const Listening = z.object({ port: z.number() });
/** What the headers of a request say of who sent it. */
const Asking = z.object({
  host: z.string().optional(),
  origin: z.string().optional(),
  cookie: z.string().optional(),
});

/** The methods of a request that only reads. Any other changes something. */
const READS = ['GET', 'HEAD'];

/**
 * The routes of the API, by what lets a caller in. Whatever lets them in, a request that changes
 * something is refused until the human trusts the repository, but for the one that says they do.
 */
export interface ServedRoutes {
  /** Those that need T-Flow's key: every one, but for a reason. */
  behindTheKey: readonly Routes[];
  /** Behind the key as well, and open before the repository is trusted. */
  beforeTheTrust: readonly Routes[];
  /** Those that ask for a key of their own. */
  withTheirOwn: readonly Routes[];
}

/** The one address T-Flow serves: its API, the stream of events, and the app. */
export class HttpServer {
  private readonly app: FastifyInstance;

  constructor(
    routes: ServedRoutes,
    errors: ErrorReplies,
    webApp: WebApp,
    private readonly ownAddress: OwnAddress,
    private readonly keyGuard: KeyGuard,
    private readonly trust: Pick<Trust, 'check'>,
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
    this.takeTheKeyFromPages();
    this.app.register(multipart, { limits: { fileSize: MOST_FILE_BYTES, files: 1 } });
    errors.register(this.app);
    this.serve(routes.behindTheKey, this.checkKey, this.checkTrust);
    this.serve(routes.beforeTheTrust, this.checkKey);
    this.serve(routes.withTheirOwn, this.checkTrust);
    webApp.register(this.app, this.checkKey);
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
      const { host, origin } = Asking.parse(request.headers);
      if (this.ownAddress.allows({ host, origin, port: portOf(request) })) return;
      throw new Refusal(
        'not_this_server',
        'T-Flow answers only requests made to its own address, from this machine.',
      );
    });
  }

  /** A page address that carries the key leads to the same one without it, and to a cookie. */
  private takeTheKeyFromPages(): void {
    this.app.addHook('onRequest', async (request, reply) => {
      if (request.method !== 'GET' || WebApp.isOfTheApi(request.url)) return;
      const { host } = Asking.parse(request.headers);
      const entry = this.keyGuard.entryAt(request.url, `http://${host}`, portOf(request));
      if (!entry) return;
      if (entry.cookie) reply.header('set-cookie', entry.cookie);
      return reply.header('cache-control', 'no-store').redirect(entry.address, 303);
    });
  }

  /**
   * Serves these routes in a scope of their own, with each check in front of all of it, in this
   * order. So it is a route that is guarded and not an address, however a caller spells that.
   */
  private serve(routes: readonly Routes[], ...checks: ((request: FastifyRequest) => void)[]): void {
    this.app.register(async (scope) => {
      for (const check of checks) scope.addHook('onRequest', async (request) => check(request));
      for (const group of routes) group.register(scope);
    });
  }

  private readonly checkKey = (request: FastifyRequest): void => {
    const { cookie } = Asking.parse(request.headers);
    this.keyGuard.check({ cookie, port: portOf(request) });
  };

  private readonly checkTrust = (request: FastifyRequest): void => {
    if (!READS.includes(request.method)) this.trust.check();
  };
}

function portOf(request: FastifyRequest): number {
  return request.raw.socket.localPort ?? 0;
}
