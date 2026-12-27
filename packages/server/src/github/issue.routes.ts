import type { IssuePreview } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Issues } from './issues.js';

const IssueQuery = z.object({
  ref: z.string({ error: 'say which issue: its number or its link' }),
});

/** `GET /api/issue?ref=`: an issue, previewed before work is added from it. */
export class IssueRoutes extends Routes {
  constructor(
    private readonly issues: Issues,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/issue', (request): Promise<IssuePreview> => {
      return this.issues.preview(this.input.read(IssueQuery, request.query).ref);
    });
  }
}
