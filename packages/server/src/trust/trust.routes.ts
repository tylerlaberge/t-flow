import type { Project } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import type { Announcer } from '../events/announcer.js';
import { Routes } from '../http/routes.js';
import type { ProjectSummary } from '../project/project-summary.js';
import type { TrustQuestion } from './trust-question.js';

/** `POST /api/project/trust`: the human trusts the repository, and agents may run in it. */
export class TrustRoutes extends Routes {
  constructor(
    private readonly question: TrustQuestion,
    private readonly project: ProjectSummary,
    private readonly announcer: Pick<Announcer, 'projectIfChanged'>,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.post('/api/project/trust', async (): Promise<Project> => {
      await this.question.answer();
      this.announcer.projectIfChanged();
      return this.project.now();
    });
  }
}
