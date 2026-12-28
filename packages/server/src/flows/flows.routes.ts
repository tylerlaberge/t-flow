import type { Flow, FlowDraft, Flows } from '@t-flow/contract';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Refusal } from '../errors/refusal.js';
import type { Input } from '../http/input.js';
import { Routes } from '../http/routes.js';
import type { Repositories } from '../repositories/repositories.js';
import type { FlowDrafts } from './flow-drafts.js';
import type { FlowsFile } from './flows-file.js';
import { LoneFlow } from './lone-flow.js';

/** The most a human may write to Claude about a flow at once. */
const MOST_CHARACTERS = 4_000;
/** The longest flow that is taken: far more than anyone would write by hand. */
const MOST_YAML_CHARACTERS = 100_000;

const words = (what: string) =>
  z
    .string()
    .trim()
    .min(1, `${what} is needed`)
    .max(MOST_CHARACTERS, `${what} may be ${MOST_CHARACTERS.toLocaleString('en')} characters long`);

const Yaml = z.string().min(1).max(MOST_YAML_CHARACTERS);

const DescribeFlowBody = z.object({
  description: words('a description of the flow'),
  revises: z.object({ yaml: Yaml, changes: words('what to change') }).optional(),
});

const AddFlowBody = z.object({ yaml: Yaml });

/** `/api/flows`: the flows the developer configures, having Claude draft one, and adding it. */
export class FlowsRoutes extends Routes {
  constructor(
    private readonly flows: FlowsFile,
    private readonly drafts: FlowDrafts,
    private readonly repositories: Pick<Repositories, 'namedOrOnly'>,
    private readonly input: Input,
  ) {
    super();
  }

  register(app: FastifyInstance): void {
    app.get('/api/flows', (): Flows => this.flows.current());

    app.post(
      '/api/flows/drafts',
      { config: { about: 'anywhere' } },
      (request, reply): Promise<FlowDraft> => {
        const { description, revises } = this.input.read(DescribeFlowBody, request.body);
        const asked = this.repositories.namedOrOnly(this.input.repository(request.query));
        // Claude is told nothing that a repository says of itself before the human trusts it.
        const repository = asked?.trust.isGiven ? asked.record.name : null;
        // Claude takes its time. When whoever asked goes away meanwhile, it is not kept at it.
        const gone = new AbortController();
        reply.raw.once('close', () => gone.abort());
        const described = { description, ...(revises && { revises }) };
        return this.drafts.write(described, repository, gone.signal);
      },
    );

    app.post('/api/flows', { config: { about: 'anywhere' } }, (request, reply): Flow => {
      const reading = LoneFlow.read(this.input.read(AddFlowBody, request.body).yaml);
      if (!reading.valid) {
        const { message, issues } = reading.problem;
        throw new Refusal('invalid_input', message, issues);
      }
      reply.status(201);
      return this.flows.add(reading.flow);
    });
  }
}
