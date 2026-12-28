import type { Flows } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { Routes } from '../http/routes.js';
import type { FlowsFile } from './flows-file.js';

/** `GET /api/flows`: the flows the repository configures. */
export class FlowsRoutes extends Routes {
  constructor(private readonly flows: FlowsFile) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/flows', (): Flows => this.flows.current());
  }
}
