import { type Project, VERSION } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Repositories } from '../repositories/repositories.js';
import type { ProjectSummary } from './project-summary.js';

/** `GET /api/project` and `GET /api/health`: the board and a repository of it, and that T-Flow serves. */
export class ProjectRoutes extends Routes {
  constructor(
    private readonly project: ProjectSummary,
    private readonly repositories: Pick<Repositories, 'namedOrOnly'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/health', () => ({ status: 'ok', version: VERSION }));

    app.get('/api/project', async (request): Promise<Project> => {
      const repository = this.repositories.namedOrOnly(this.input.repository(request.query));
      await repository?.readAnew();
      return this.project.now(repository);
    });
  }
}
