import type { Project } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { ProjectSummary } from '../project/project-summary.js';
import type { Repositories } from '../repositories/repositories.js';

/** An answer of another kind is refused, and never taken for a plain yes. */
const TrustBody = z.strictObject({}).nullish();

/** `POST /api/project/trust`: the human trusts the repository, and agents may run in it. */
export class TrustRoutes extends Routes {
  constructor(
    private readonly repositories: Pick<Repositories, 'named' | 'trust'>,
    private readonly project: ProjectSummary,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    // The repository has to be there, and is not trusted yet: that is what this is to say.
    app.post(
      '/api/project/trust',
      { config: { about: 'seen-to-by-the-route' } },
      async (request): Promise<Project> => {
        const repository = this.repositories.named(this.input.repository(request.query));
        this.input.read(TrustBody, request.body);
        await this.repositories.trust(repository);
        return this.project.now(repository);
      },
    );
  }
}
