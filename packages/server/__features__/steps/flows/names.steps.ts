import { type Flow, flowIsFor } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { flowsFileOf } from '@t-flow/testing/flow/flow-sketch';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FlowSchema } from '../../../src/flows/flow.schema.js';
import { FlowsReader } from '../../../src/flows/flows-reader.js';

// Whether a flow is for a repository, by the names that it has: the one rule that the server and the app
// go by, with no server.

/** The flow that a scenario speaks of, by the repositories that it names. */
class NamingFlow {
  /** `null`: it names none. */
  repositories: string[] | null = null;
  /** The flow as it was stored with work, before a flow had `repositories` at all. */
  stored: unknown = null;
}

const isFor = (world: TFlowWorld, repository: string) =>
  flowIsFor(world.its(NamingFlow), repository);

function anyFlow(): Flow {
  const step = { stage: 'Do', step: 'Do it', by: 'agent', guidance: 'Do it.', returnsTo: '' };
  const text = flowsFileOf([{ id: 'one', name: 'One', lines: {}, steps: [step] }]);
  const reading = new FlowsReader('flows.yaml').read(text);
  const [flow] = reading.valid ? reading.flows : [];
  if (!flow) throw new Error('The flow of this step did not read.');
  return flow;
}

Given('a flow that is only for {string}', (world: TFlowWorld, name: string) => {
  world.its(NamingFlow).repositories = [name];
});

Given(
  'a flow that is only for {string} and {string}',
  (world: TFlowWorld, one: string, other: string) => {
    world.its(NamingFlow).repositories = [one, other];
  },
);

Given('a flow that names no repositories', (world: TFlowWorld) => {
  world.its(NamingFlow).repositories = null;
});

Given('work that was stored before a flow could name repositories', (world: TFlowWorld) => {
  const { repositories: _, ...before } = anyFlow();
  expect(before).not.toHaveProperty('repositories');
  world.its(NamingFlow).stored = before;
});

When("T-Flow reads that work's flow", (world: TFlowWorld) => {
  const flow = world.its(NamingFlow);
  flow.repositories = FlowSchema.parse(flow.stored).repositories;
});

Then('that flow is for the repository {string}', (world: TFlowWorld, repository: string) => {
  expect(isFor(world, repository)).toBe(true);
});

Then('that flow is not for the repository {string}', (world: TFlowWorld, repository: string) => {
  expect(isFor(world, repository)).toBe(false);
});

/** Unicode's two ways of it: a program may give either to a folder that is made with this name. */
Then(
  'that flow is for the repository {string}, whether its "ö" is written as one letter or as two marks',
  (world: TFlowWorld, repository: string) => {
    const [asOne, asTwo] = [repository.normalize('NFC'), repository.normalize('NFD')];
    expect(asOne).not.toBe(asTwo);
    expect([isFor(world, asOne), isFor(world, asTwo)]).toEqual([true, true]);
  },
);

Then('that flow names no repositories', (world: TFlowWorld) => {
  expect(world.its(NamingFlow).repositories).toBeNull();
});
