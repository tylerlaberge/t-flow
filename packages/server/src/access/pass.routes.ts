import type { Pass } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { Routes } from '../http/routes.js';
import type { Passes } from './passes.js';

/** `POST /api/passes`: a pass, for whoever has the key to open the app in a browser that has none. */
export class PassRoutes extends Routes {
  constructor(private readonly passes: Pick<Passes, 'issue'>) {
    super();
  }

  register(app: FastifyInstance): void {
    // It changes nothing of anybody's: it is worth what the key is worth that was shown for it.
    app.post(
      '/api/passes',
      { config: { about: 'seen-to-by-the-route' } },
      (): Pass => ({ pass: this.passes.issue() }),
    );
  }
}
