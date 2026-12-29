import type { LinkPreview } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Repositories } from '../repositories/repositories.js';
import { GivenLink } from './given-link.js';

const LinkQuery = z.object({ url: z.string({ error: 'say which link' }) });

/** `GET /api/link?url=`: what T-Flow makes of a link, before work is started from it. */
export class LinkRoutes extends Routes {
  constructor(
    private readonly repositories: Pick<Repositories, 'named' | 'mustBeThere'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/link', async (request): Promise<LinkPreview> => {
      const given = GivenLink.read(this.input.read(LinkQuery, request.query).url);
      const repository = this.repositories.named(this.input.repository(request.query));
      await this.repositories.mustBeThere(repository);
      const branch = await repository.tools.worktrees.branchFor(given.title);
      return { ...given.link(), branch };
    });
  }
}
