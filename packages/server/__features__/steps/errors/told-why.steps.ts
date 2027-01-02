import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { z } from 'zod';
import { KeyGuard } from '../../../src/access/key-guard.js';
import { Passes } from '../../../src/access/passes.js';
import { ServerKey } from '../../../src/access/server-key.js';
import { Refusal } from '../../../src/errors/refusal.js';
import { ErrorReplies } from '../../../src/http/error-replies.js';
import { HttpServer } from '../../../src/http/http-server.js';
import { Input } from '../../../src/http/input.js';
import { OwnAddress } from '../../../src/http/own-address.js';
import { Routes } from '../../../src/http/routes.js';
import { WebApp } from '../../../src/http/web-app.js';
import { TickingClock } from '../../fakes/ticking-clock.js';

// A server with two addresses at which T-Flow fails: one behind its key, and one that asks for a key of its own.

const WHY = 'the disk is full';

/** An address where whatever is asked fails, once whoever asks has shown the key that it takes itself, if any. */
class FailingRoutes extends Routes {
  constructor(
    private readonly address: string,
    private readonly itsOwnKey: ServerKey | null = null,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    const onRequest = async ({ headers }: FastifyRequest) => {
      if (this.itsOwnKey && headers.authorization !== `Bearer ${this.itsOwnKey.text}`)
        throw new Refusal('no_key', 'Only who has the key for heavy commands is let in.');
    };
    app.get(this.address, { onRequest }, () => {
      throw new Error(WHY);
    });
  }
}

const Answered = z.object({
  error: z.object({ code: z.string(), message: z.string(), details: z.string().optional() }),
});

class FailingServer {
  readonly logged: { message: string; cause: unknown }[] = [];
  /** The last answer, as it came. */
  answer: { status: number; text: string } | null = null;
  private readonly key = ServerKey.random();

  async isAskedBy(caller: 'who has the key' | 'a heavy command'): Promise<void> {
    const errors = new ErrorReplies({
      error: (message, cause) => void this.logged.push({ message, cause }),
    });
    const server = new HttpServer(
      {
        behindTheKey: [new FailingRoutes('/api/fails')],
        withTheirOwn: [new FailingRoutes('/api/fails-for-commands', this.key.forTurns)],
      },
      errors,
      new WebApp(errors),
      new OwnAddress(),
      new KeyGuard(this.key, new Passes(new TickingClock())),
      { check: async () => {} },
      new Input(),
    );
    const url = await server.listen(0);
    try {
      const asked =
        caller === 'a heavy command'
          ? fetch(`${url}/api/fails-for-commands`, {
              headers: { authorization: `Bearer ${this.key.forTurns.text}` },
            })
          : fetch(`${url}/api/fails`, { headers: { cookie: this.cookieAt(url) } });
      const response = await asked;
      this.answer = { status: response.status, text: await response.text() };
    } finally {
      await server.close();
    }
  }

  get error() {
    return Answered.parse(JSON.parse(this.answer?.text ?? '')).error;
  }

  private cookieAt(url: string): string {
    return `t-flow-key-${new URL(url).port}=${this.key.text}`;
  }
}

When('a caller who shows the key asks for what fails', (world: TFlowWorld) =>
  world.its(FailingServer).isAskedBy('who has the key'),
);

When('a heavy command asks for what fails', (world: TFlowWorld) =>
  world.its(FailingServer).isAskedBy('a heavy command'),
);

Then(
  'the answer is {int}, {string}, and says {string}',
  (world: TFlowWorld, status: number, code: string, message: string) => {
    const { answer, error } = world.its(FailingServer);
    expect(answer?.status).toBe(status);
    expect(error).toMatchObject({ code, message });
  },
);

Then('the answer has the details of {string}', (world: TFlowWorld, why: string) => {
  const { details } = world.its(FailingServer).error;
  expect(details).toContain(`Error: ${why}\n    at `);
  expect(details).toContain('told-why.steps.ts');
});

Then(
  'the answer has no details, and {string} is nowhere in it',
  (world: TFlowWorld, why: string) => {
    const { answer, error } = world.its(FailingServer);
    expect(error.details).toBeUndefined();
    expect(answer?.text).not.toContain(why);
  },
);

Then(
  'the log is told once that {string}, for the error {string}',
  (world: TFlowWorld, message: string, why: string) => {
    expect(world.its(FailingServer).logged).toEqual([{ message, cause: new Error(why) }]);
  },
);
