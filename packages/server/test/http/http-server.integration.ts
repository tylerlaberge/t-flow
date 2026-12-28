import type { FastifyInstance } from 'fastify';
import { describe, expect, test } from 'vitest';
import { KeyGuard } from '../../src/access/key-guard.js';
import { Passes } from '../../src/access/passes.js';
import { ServerKey } from '../../src/access/server-key.js';
import { ErrorReplies } from '../../src/http/error-replies.js';
import { HttpServer } from '../../src/http/http-server.js';
import { Input } from '../../src/http/input.js';
import { OwnAddress } from '../../src/http/own-address.js';
import { Routes } from '../../src/http/routes.js';
import { WebApp } from '../../src/http/web-app.js';
import { TickingClock } from '../fakes/ticking-clock.js';

/** A group of routes as a test writes them. */
class SomeRoutes extends Routes {
  constructor(private readonly write: (app: FastifyInstance) => void) {
    super();
  }

  register(app: FastifyInstance): void {
    this.write(app);
  }
}

/** Starts a server with these routes, on any free port, and gives what became of that. */
async function startWith(write: (app: FastifyInstance) => void): Promise<string> {
  const errors = new ErrorReplies({ error: () => {} });
  const server = new HttpServer(
    { behindTheKey: [new SomeRoutes(write)], withTheirOwn: [] },
    errors,
    new WebApp(errors),
    new OwnAddress(),
    new KeyGuard(ServerKey.random(), new Passes(new TickingClock())),
    { check: async () => {} },
    new Input(),
  );
  try {
    await server.listen(0);
    return 'It starts.';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  } finally {
    await server.close();
  }
}

describe('a route that changes something', () => {
  test('keeps the server from starting when it does not say what: nobody would guard it', async () => {
    expect(await startWith((app) => app.post('/api/new', () => ({})))).toContain('/api/new');
    expect(await startWith((app) => app.delete('/api/new', () => ({})))).toContain('/api/new');
  });

  test('is served once it says so, and one that only reads need not', async () => {
    const started = await startWith((app) => {
      app.post('/api/new', { config: { about: 'work' } }, () => ({}));
      app.get('/api/old', () => ({}));
    });

    expect(started).toBe('It starts.');
  });
});
