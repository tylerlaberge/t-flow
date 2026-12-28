import type { Handoff, History, Work } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Handoffs } from '../handoffs/handoffs.js';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import { ModelName } from '../models/model-name.js';
import type { Repositories } from '../repositories/repositories.js';
import type { AgentControls } from './agent-controls.js';
import type { Board } from './board.js';
import type { Gate } from './gate.js';
import type { WorkHistory } from './history.js';
import type { WorkViews } from './work-views.js';

const AddWorkBody = z
  .object({
    issue: z.union([z.string().trim().min(1), z.number().int().positive()]).optional(),
    description: z.string().optional(),
    note: z.string().optional(),
    flow: z.string().min(1).optional(),
    model: ModelName.optional(),
    branch: z.string().optional(),
    attachments: z.array(z.string()).optional(),
  })
  .superRefine((work, issues) => {
    const described = (work.description ?? '').trim() !== '';
    const fromIssue = work.issue !== undefined;
    if (described && fromIssue) {
      issues.addIssue({
        code: 'custom',
        message: 'Work starts from an issue or from a description, not from both.',
      });
    }
    if (!described && !fromIssue) {
      issues.addIssue({
        code: 'custom',
        message: 'Work needs something to do: an issue, or a description.',
      });
    }
  });

const DecisionBody = z.object({ note: z.string().optional() }).optional();

/** What the board's routes call. */
export interface BoardDesks {
  board: Board;
  gate: Gate;
  controls: AgentControls;
  handoffs: Handoffs;
  history: WorkHistory;
  views: WorkViews;
}

/**
 * `/api/work`: adding work, reading it, deciding at its gates and controlling its agent. And
 * `/api/agents`: controlling all agents at once.
 */
export class WorkRoutes extends Routes {
  constructor(
    private readonly desks: BoardDesks,
    private readonly repositories: Pick<Repositories, 'named'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    const { board, gate, controls, handoffs, history, views } = this.desks;
    const id = (params: unknown) => this.input.workId(params);
    const aboutWork = { config: { about: 'work' } } as const;
    const note = (body: unknown) => this.input.read(DecisionBody, body ?? undefined)?.note;

    app.get('/api/work', (): { work: Work[] } => ({ work: views.all() }));

    app.post(
      '/api/work',
      { config: { about: 'repository' } },
      async (request, reply): Promise<Work> => {
        const repository = this.repositories.named(this.input.repository(request.query));
        const added = await board.add(this.input.read(AddWorkBody, request.body), repository);
        reply.status(201);
        return views.of(added);
      },
    );

    app.get('/api/work/:id', (request): Work => views.of(board.get(id(request.params))));

    app.delete('/api/work/:id', { config: { about: 'work-to-remove' } }, async (request, reply) => {
      await board.remove(id(request.params));
      return reply.status(204).send();
    });

    app.post('/api/work/:id/approve', aboutWork, async (request): Promise<Work> => {
      const approved = await gate.approve(id(request.params), note(request.body)?.trim() || null);
      return views.of(approved);
    });

    app.post('/api/work/:id/request-changes', aboutWork, async (request): Promise<Work> => {
      const sentBack = await gate.requestChanges(id(request.params), note(request.body) ?? '');
      return views.of(sentBack);
    });

    app.post(
      '/api/work/:id/pause',
      aboutWork,
      async (request): Promise<Work> => views.of(await controls.pause(id(request.params))),
    );

    app.post(
      '/api/work/:id/resume',
      aboutWork,
      async (request): Promise<Work> => views.of(await controls.resume(id(request.params))),
    );

    app.post(
      '/api/work/:id/interrupt',
      aboutWork,
      async (request): Promise<Work> => views.of(await controls.interrupt(id(request.params))),
    );

    app.post(
      '/api/work/:id/retry',
      aboutWork,
      async (request): Promise<Work> => views.of(await controls.retry(id(request.params))),
    );

    app.post(
      '/api/work/:id/start-now',
      aboutWork,
      async (request): Promise<Work> => views.of(await controls.startNow(id(request.params))),
    );

    app.post(
      '/api/agents/pause-all',
      { config: { about: 'anywhere' } },
      async (): Promise<{ work: Work[] }> => {
        const paused = await controls.pauseAll();
        return { work: paused.map((work) => views.of(work)) };
      },
    );

    app.post(
      '/api/agents/resume-all',
      { config: { about: 'anywhere' } },
      async (): Promise<{ work: Work[] }> => {
        const resumed = await controls.resumeAll();
        return { work: resumed.map((work) => views.of(work)) };
      },
    );

    app.get('/api/work/:id/handoffs', (request): { handoffs: Handoff[] } => ({
      handoffs: handoffs.ofWork(board.get(id(request.params)).id),
    }));

    app.get(
      '/api/work/:id/history',
      (request): History => history.of(board.get(id(request.params))),
    );
  }
}
