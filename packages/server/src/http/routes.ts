import type { FastifyInstance } from 'fastify';

/** A group of the API's routes. Each parses what it is sent, calls one method, and answers. */
export abstract class Routes {
  abstract register(app: FastifyInstance): void;
}
