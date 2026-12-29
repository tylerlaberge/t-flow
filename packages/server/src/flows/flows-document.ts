import { z } from 'zod';
import { ModelName } from '../models/model-name.js';
import { FlowRules } from './flow-rules.js';

const StepSchema = z
  .strictObject({
    id: z.string().min(1).optional(),
    by: z.enum(['agent', 'human'], { error: 'a step is done by agent or human' }),
    name: z.string({ error: 'a step needs a name' }).trim().min(1, 'a step needs a name'),
    guidance: z.string().trim().optional(),
    changes_return_to: z.string().min(1).optional(),
  })
  .superRefine((step, issues) => {
    if (step.by !== 'agent') return;
    if (!step.guidance) {
      issues.addIssue({
        code: 'custom',
        path: ['guidance'],
        message: "a step of the agent's needs guidance: what the agent is told at this step",
      });
    }
    if (step.changes_return_to !== undefined) {
      issues.addIssue({
        code: 'custom',
        path: ['changes_return_to'],
        message: 'only a step of the human’s can send work back',
      });
    }
  });

const StageSchema = z.strictObject({
  id: z.string().min(1).optional(),
  name: z.string({ error: 'a stage needs a name' }).trim().min(1, 'a stage needs a name'),
  steps: z
    .array(StepSchema, { error: 'a stage needs at least one step' })
    .min(1, 'a stage needs at least one step'),
});

/**
 * A repository as a flow names it: `quietloop/switchyard`, or `switchyard` alone. The second may hold
 * anything but a slash, since a repository without a remote is called what its folder is. The first is
 * taken for no path, and no part of an address: `~/switchyard`, `git@github.com:quietloop/switchyard.git`.
 */
const REPOSITORY_NAME = /^(?:(?!(?:\.{1,2}|~)\/)[^/:]+\/(?![^/]*\.git$)[^/]+|[^/]+)$/i;

const RepositoryName = z
  .string({ error: 'must be a name, in quotes if it is a number' })
  .regex(
    REPOSITORY_NAME,
    'must be a name and no address: quietloop/switchyard, or switchyard alone',
  );

/** What a flow names this repository by: its name, or the last part of one that reads as a path. */
export const namedInFlows = (repository: string): string =>
  REPOSITORY_NAME.test(repository) ? repository : repository.slice(repository.lastIndexOf('/') + 1);

/** What the work of a flow is given as. `issue` is what a flow said when a GitHub issue was the only link. */
const FlowInputSchema = z
  .enum(['link', 'description', 'issue'], { error: 'must be link or description' })
  .transform((input) => (input === 'issue' ? 'link' : input));

const FlowSchema = z
  .strictObject({
    name: z.string({ error: 'a flow needs a name' }).trim().min(1, 'a flow needs a name'),
    description: z.string().trim().optional(),
    default: z.boolean({ error: 'must be true or false' }).optional(),
    input: FlowInputSchema.optional(),
    model: ModelName.optional(),
    repositories: z
      .array(RepositoryName, { error: 'must be a list, though of one: [switchyard]' })
      .min(1, 'must name at least one repository, or leave it out: the flow is then for every one')
      .optional(),
    changes_return_to: z.string().min(1).optional(),
    stages: z
      .array(StageSchema, { error: 'a flow needs at least one stage' })
      .min(1, 'a flow needs at least one stage'),
  })
  .superRefine((flow, issues) => {
    for (const { path, message } of new FlowRules(flow).broken()) {
      issues.addIssue({ code: 'custom', path, message });
    }
  });

/**
 * The flows file as it is written: `flows`, then each flow under its id. It may hold none, as when
 * the last was taken out: `flows: {}`, or nothing after the word.
 */
export const FlowsDocumentSchema = z.object(
  {
    flows: z
      .record(z.string(), FlowSchema, { error: 'must hold flows, each under an id of its own' })
      .nullable()
      .transform((flows) => flows ?? {})
      .superRefine((flows, issues) => {
        const marked = Object.keys(flows).filter((id) => flows[id]?.default === true);
        for (const id of marked.slice(1)) {
          issues.addIssue({
            code: 'custom',
            path: [id, 'default'],
            message: `only one flow can be the default, and "${marked[0]}" is already`,
          });
        }
      }),
  },
  { error: 'the file holds its flows under "flows"' },
);

export type WrittenStep = z.output<typeof StepSchema>;
export type WrittenFlow = z.output<typeof FlowSchema>;
