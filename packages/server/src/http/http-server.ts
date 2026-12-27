import multipart from '@fastify/multipart';
import fastify, { type FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CannotStart } from '../errors/cannot-start.js';
import type { ErrorReplies } from './error-replies.js';
import type { Routes } from './routes.js';
import type { WebApp } from './web-app.js';

/** The largest file a human may attach. */
const MOST_FILE_BYTES = 1024 * 1024 * 1024;
/** The largest JSON body: room for a long description, or the summary of a handoff. */
const MOST_BODY_BYTES = 16 * 1024 * 1024;

const PortInUse = z.object({ code: z.literal('EADDRINUSE') });
const Listening = z.object({ port: z.number() });

/** The one address T-Flow serves: its API, the stream of events, and the app. */
export class HttpServer {
  private readonly app: FastifyInstance;

  constructor(routes: readonly Routes[], errors: ErrorReplies, webApp: WebApp) {
    // Open event streams never end by themselves: closing the server closes them.
    this.app = fastify({ forceCloseConnections: true, bodyLimit: MOST_BODY_BYTES });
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
}
