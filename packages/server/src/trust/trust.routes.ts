import type { Project, TrustAnswer } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { ProjectSummary } from '../project/project-summary.js';
import type { Answers } from '../repositories/answers.js';
import type { Repositories } from '../repositories/repositories.js';

/** An answer of another kind is refused, and never taken for a plain yes. */
const TrustBody = z
  .strictObject({ as: z.string().min(1).optional() })
  .nullish()
  .transform((said) => (said ?? {}) satisfies TrustAnswer);

/**
 * `POST /api/project/trust`: the human trusts the repository, and agents may run in it. `as`: it is one of
 * the board, come back in a new copy.
 */
export class TrustRoutes extends Routes {
  constructor(
    private readonly repositories: Pick<Repositories, 'named'>,
    private readonly answers: Answers,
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
        const { as } = this.input.read(TrustBody, request.body);
        const { answers } = this;
        const trusted = await (as === undefined
          ? answers.trust(repository)
          : answers.trustAs(repository, as));
        return this.project.now(trusted);
      },
    );
  }
}
