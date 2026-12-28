import type { Models } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Repositories } from '../repositories/repositories.js';
import type { ModelCatalog } from './model-catalog.js';

/** `GET /api/models`: the models work can be given, and the one it gets when none is picked. */
export class ModelsRoutes extends Routes {
  constructor(
    private readonly catalog: ModelCatalog,
    private readonly repositories: Pick<Repositories, 'namedOrOnly'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/models', (request): Promise<Models> => {
      const repository = this.repositories.namedOrOnly(this.input.repository(request.query));
      return this.catalog.read(repository);
    });
  }
}
