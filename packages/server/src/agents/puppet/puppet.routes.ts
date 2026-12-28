import type { FastifyInstance } from 'fastify';
import type { Board } from '../../board/board.js';
import { Refusal } from '../../errors/refusal.js';
import type { Input } from '../../http/input.js';
import { Routes } from '../../http/routes.js';
import { PuppetActSchema } from './puppet-act.js';
import type { PuppetActResult } from './puppet-agent.js';
import { PuppetPlanSchema } from './puppet-plan.js';
import type { PuppetRuntime } from './puppet-runtime.js';
import { PuppetAnswerSchema } from './puppet-writer.js';

/**
 * `POST /puppet/agents/:id/acts`: the strings of the puppet agents, for tests to pull. And
 * `POST /puppet/plan`: how much of a Claude plan is used, for tests to say. And
 * `/puppet/flow-writer`: what Claude was asked to write, and what it answers. They exist only while
 * the runtime is `puppet`.
 */
export class PuppetRoutes extends Routes {
  constructor(
    private readonly runtime: PuppetRuntime,
    private readonly board: Board,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.post(
      '/puppet/agents/:id/acts',
      { config: { about: 'work' } },
      (request): Promise<PuppetActResult> => {
        const work = this.board.get(this.input.workId(request.params));
        const act = this.input.read(PuppetActSchema, request.body);
        const puppet = this.runtime.agentOf(work.id);
        if (!puppet) {
          throw new Refusal('not_working', `"${work.title}" has no agent at work on it now.`);
        }
        return puppet.perform(act);
      },
    );

    app.post('/puppet/plan', { config: { about: 'anywhere' } }, (request) => {
      this.runtime.planUses(this.input.read(PuppetPlanSchema, request.body).usage);
      return {};
    });

    app.get('/puppet/flow-writer/requests', () => {
      const { asked, waiting } = this.runtime.writer;
      return { asked, waiting };
    });

    app.post('/puppet/flow-writer/answers', { config: { about: 'anywhere' } }, (request) => {
      this.runtime.writer.answer(this.input.read(PuppetAnswerSchema, request.body));
      return {};
    });
  }
}
