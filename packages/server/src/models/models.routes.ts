import type { Models } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { Routes } from '../http/routes.js';
import type { ModelCatalog } from './model-catalog.js';

/** `GET /api/models`: the models work can be given, and the one it gets when none is picked. */
export class ModelsRoutes extends Routes {
  constructor(private readonly catalog: ModelCatalog) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/models', (): Promise<Models> => this.catalog.read());
  }
}
