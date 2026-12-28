import { type Project, VERSION } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { Routes } from '../http/routes.js';
import type { TrustQuestion } from '../trust/trust-question.js';
import type { BaseBranch } from '../workspace/base-branch.js';
import type { ProjectSummary } from './project-summary.js';

/** `GET /api/project` and `GET /api/health`: the repository T-Flow serves, and that it is serving. */
export class ProjectRoutes extends Routes {
  constructor(
    private readonly project: ProjectSummary,
    private readonly baseBranch: BaseBranch,
    private readonly question: Pick<TrustQuestion, 'read'>,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/health', () => ({ status: 'ok', version: VERSION }));

    app.get('/api/project', async (): Promise<Project> => {
      await Promise.all([this.baseBranch.read(), this.question.read()]);
      return this.project.now();
    });
  }
}
