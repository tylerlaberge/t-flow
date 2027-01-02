import type { ServerErrors } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { Routes } from '../http/routes.js';
import type { ErrorLog } from './error-log.js';

/** `GET /api/errors`: what went wrong in T-Flow since it was started. */
export class ErrorRoutes extends Routes {
  constructor(private readonly log: Pick<ErrorLog, 'kept'>) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/errors', (): ServerErrors => this.log.kept);
  }
}
