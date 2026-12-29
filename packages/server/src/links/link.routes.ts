import type { LinkPreview } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Repositories } from '../repositories/repositories.js';
import type { RepositoryOnBoard } from '../repositories/repository-on-board.js';
import { GivenLink } from './given-link.js';
import type { LinkedRepositories } from './linked-repositories.js';

const LinkQuery = z.object({ url: z.string({ error: 'say which link' }) });

/** `GET /api/link?url=`: what T-Flow makes of a link, before work is started from it. */
export class LinkRoutes extends Routes {
  constructor(
    private readonly repositories: Pick<Repositories, 'namedOrOnly' | 'mustBeThere'>,
    private readonly linked: Pick<LinkedRepositories, 'find'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/link', async (request): Promise<LinkPreview> => {
      const given = GivenLink.read(this.input.read(LinkQuery, request.query).url);
      const named = this.repositories.namedOrOnly(this.input.repository(request.query));
      if (named) await this.repositories.mustBeThere(named);

      const there = given.repository;
      const known = there ? await this.linked.find(there) : [];
      const goesTo = named ?? (await theOneOf(known));
      const branch = goesTo ? await goesTo.tools.worktrees.branchFor(given.title) : null;
      const repository = there && { name: there.name, known: known.map(({ id }) => id) };
      return { ...given.link(), branch, repository };
    });
  }
}

/** The repository that work from a link goes to when nobody says which: its own, if there is one such. */
async function theOneOf(known: RepositoryOnBoard[]): Promise<RepositoryOnBoard | null> {
  const [only, ...others] = known;
  if (only === undefined || others.length > 0) return null;
  return (await only.look()) === 'not-there' ? null : only;
}
