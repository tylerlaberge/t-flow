import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { FastifyInstance } from 'fastify';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { KeyGuard } from '../../../src/access/key-guard.js';
import { Passes } from '../../../src/access/passes.js';
import { ServerKey } from '../../../src/access/server-key.js';
import { ErrorReplies } from '../../../src/http/error-replies.js';
import { HttpServer } from '../../../src/http/http-server.js';
import { Input } from '../../../src/http/input.js';
import { OwnAddress } from '../../../src/http/own-address.js';
import { Routes } from '../../../src/http/routes.js';
import { WebApp } from '../../../src/http/web-app.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

// A server with addresses of the scenario's own, and whether it starts with them.

type Write = (app: FastifyInstance) => void;

class SomeRoutes extends Routes {
  constructor(private readonly write: Write) {
    super();
  }

  register(app: FastifyInstance): void {
    this.write(app);
  }
}

/** The addresses of a scenario, and what came of a start with them. */
class StartWith {
  write: Write | null = null;
  /** `null`: it started. */
  refusal: string | null = null;
  isOver = false;

  async start(): Promise<void> {
    if (this.write === null) throw new Error('No step before this one has an address.');
    const errors = new ErrorReplies({ error: () => {} });
    const server = new HttpServer(
      { behindTheKey: [new SomeRoutes(this.write)], withTheirOwn: [] },
      errors,
      new WebApp(errors),
      new OwnAddress(),
      new KeyGuard(ServerKey.random(), new Passes(new TickingClock())),
      { check: async () => {} },
      new Input(),
    );
    try {
      await server.listen(0);
    } catch (error) {
      this.refusal = error instanceof Error ? error.message : String(error);
    } finally {
      await server.close();
    }
    this.isOver = true;
  }
}

const answer = () => ({});

const has = (world: TFlowWorld, write: Write) => {
  world.its(StartWith).write = write;
};

Given(
  'an address {string} where POST changes something, which does not say what about',
  (world: TFlowWorld, address: string) => has(world, (app) => app.post(address, answer)),
);

Given(
  'an address {string} where DELETE changes something, which does not say what about',
  (world: TFlowWorld, address: string) => has(world, (app) => app.delete(address, answer)),
);

Given(
  'an address {string} where POST changes something, and which says that it is about work',
  (world: TFlowWorld, address: string) =>
    has(world, (app) => app.post(address, { config: { about: 'work' } }, answer)),
);

Given(
  'an address {string} where something can only be read, which does not say what about',
  (world: TFlowWorld, address: string) => has(world, (app) => app.get(address, answer)),
);

When('a server starts with that', (world: TFlowWorld) => world.its(StartWith).start());

Then('it does not start, and names {string}', (world: TFlowWorld, address: string) => {
  expect(world.its(StartWith).refusal).toContain(address);
});

Then('it starts', (world: TFlowWorld) => {
  expect(world.its(StartWith)).toMatchObject({ isOver: true, refusal: null });
});
