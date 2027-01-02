import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { KeyGuard } from '../../../src/access/key-guard.js';
import { Passes } from '../../../src/access/passes.js';
import { ServerKey } from '../../../src/access/server-key.js';
import { HeavyRoutes } from '../../../src/heavy/heavy.routes.js';
import { HeavyTurns } from '../../../src/heavy/heavy-turns.js';
import { ErrorReplies } from '../../../src/http/error-replies.js';
import { HttpServer } from '../../../src/http/http-server.js';
import { Input } from '../../../src/http/input.js';
import { OwnAddress } from '../../../src/http/own-address.js';
import { WebApp } from '../../../src/http/web-app.js';
import type { ChangeGuard } from '../../../src/repositories/change-guard.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

// A server that fails as it looks for the work that a heavy command says it is of.

class ServerOfHeavyCommands {
  readonly logged: { message: string; about: string | undefined }[] = [];

  async isAskedForATurnBy(work: string): Promise<void> {
    const key = ServerKey.random();
    const errors = new ErrorReplies({
      error: (message, _cause, about) => void this.logged.push({ message, about }),
    });
    const input = new Input();
    const changes: Pick<ChangeGuard, 'check'> = {
      // The route looks for the work by itself, once it has read which one that is.
      check: async (about) => {
        if (about === 'work') throw new Error('the disk is full');
      },
    };
    const server = new HttpServer(
      {
        behindTheKey: [],
        withTheirOwn: [new HeavyRoutes(new HeavyTurns(null), input, key.forTurns, changes)],
      },
      errors,
      new WebApp(errors),
      new OwnAddress(),
      new KeyGuard(key, new Passes(new TickingClock())),
      changes,
      input,
    );
    const url = await server.listen(0);
    try {
      const { status } = await fetch(`${url}/api/heavy-commands`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${key.forTurns.text}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ work, command: 'npm test' }),
      });
      expect(status).toBe(500);
    } finally {
      await server.close();
    }
  }
}

When(
  'a heavy command of the work {string} asks for its turn, and T-Flow fails at looking for the work',
  (world: TFlowWorld, work: string) => world.its(ServerOfHeavyCommands).isAskedForATurnBy(work),
);

Then(
  'the log of the server is told {string}, about {string}',
  (world: TFlowWorld, message: string, about: string) => {
    expect(world.its(ServerOfHeavyCommands).logged).toEqual([{ message, about }]);
  },
);
