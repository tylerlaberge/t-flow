import type { IssuePreview } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Repositories } from '../repositories/repositories.js';

const IssueQuery = z.object({
  ref: z.string({ error: 'say which issue: its number or its link' }),
});

/** `GET /api/issue?ref=`: an issue, previewed before work is added from it. */
export class IssueRoutes extends Routes {
  constructor(
    private readonly repositories: Pick<Repositories, 'named' | 'mustBeThere'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/issue', async (request): Promise<IssuePreview> => {
      const { ref } = this.input.read(IssueQuery, request.query);
      const repository = this.repositories.named(this.input.repository(request.query));
      await this.repositories.mustBeThere(repository);
      return repository.tools.issues.preview(ref);
    });
  }
}
