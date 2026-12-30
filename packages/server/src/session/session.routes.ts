import type { MessageReceipt, Session, Work } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Board } from '../board/board.js';
import type { WorkViews } from '../board/work-views.js';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Conversation } from './conversation.js';
import type { Sessions } from './sessions.js';

const SessionQuery = z.object({ after: z.coerce.number().int().min(0).optional() });

const MessageBody = z.object({
  text: z.string({ error: 'a message needs words' }),
  attachments: z.array(z.string()).optional(),
});

const AnswerBody = z.union([z.object({ option: z.string() }), z.object({ text: z.string() })], {
  error: 'an answer is one of the options, or words of your own',
});

const MessageAddress = z.object({ id: z.string().min(1), message: z.string().min(1) });

/** `/api/work/:id/session`, `/messages` and `/answer`: the transcript, and what the human says into it. */
export class SessionRoutes extends Routes {
  constructor(
    private readonly sessions: Sessions,
    private readonly conversation: Conversation,
    private readonly board: Board,
    private readonly views: WorkViews,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    const aboutWork = { config: { about: 'work' } } as const;

    app.get('/api/work/:id/session', (request): Session => {
      const work = this.board.get(this.input.workId(request.params));
      return this.sessions.of(work.id, this.input.read(SessionQuery, request.query).after);
    });

    app.post('/api/work/:id/messages', aboutWork, (request): Promise<MessageReceipt> => {
      const message = this.input.read(MessageBody, request.body);
      return this.conversation.say(this.input.workId(request.params), message);
    });

    app.delete('/api/work/:id/messages/:message', aboutWork, async (request, reply) => {
      const address = this.input.read(MessageAddress, request.params);
      await this.conversation.takeBack(address.id, address.message);
      return reply.status(204).send();
    });

    app.post(
      '/api/work/:id/messages/:message/send-now',
      aboutWork,
      (request): Promise<MessageReceipt> => {
        const address = this.input.read(MessageAddress, request.params);
        return this.conversation.sendNow(address.id, address.message);
      },
    );

    app.post('/api/work/:id/answer', aboutWork, async (request): Promise<Work> => {
      const answer = this.input.read(AnswerBody, request.body);
      return this.views.of(
        await this.conversation.answer(this.input.workId(request.params), answer),
      );
    });
  }
}
