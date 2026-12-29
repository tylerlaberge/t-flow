import type { FlowDraft } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { EXAMPLE_FLOW } from '../../../src/flows/example-flow.js';
import { LoneFlow, type LoneFlowReading } from '../../../src/flows/lone-flow.js';

// One flow by itself, with no server: how it is written, and what it is called among others.

function flowIn(yaml: string): LoneFlow {
  const reading = LoneFlow.read(yaml);
  if (!reading.valid) throw new Error(reading.problem.issues.join('\n'));
  return reading.flow;
}

class OneFlow {
  /** The flow as it was at the beginning, and as it is now. */
  before: LoneFlow | null = null;
  now: LoneFlow | null = null;
  id = '';
  /** What the draft was at the beginning, where a scenario reads it again. */
  first: FlowDraft | null = null;
  reading: LoneFlowReading | null = null;

  startFrom(yaml: string): void {
    this.before = flowIn(yaml);
    this.now = this.before;
  }

  get flow(): LoneFlow {
    if (this.now === null) throw new Error('No step before this one has a flow.');
    return this.now;
  }

  get original(): LoneFlow {
    if (this.before === null) throw new Error('No step before this one has a flow.');
    return this.before;
  }

  /** The flow as a draft, where there are no others. */
  get draft(): FlowDraft {
    return this.flow.draftAmong([]);
  }
}

// The id

Given(
  'a flow that Claude called {string} and wrote with the id {string}',
  (world: TFlowWorld, name: string, id: string) => {
    const step = { by: 'agent', name: 'Do it', guidance: 'Do the work.' };
    const flow = { name, stages: [{ name: 'Do', steps: [step] }] };
    // JSON is YAML too.
    world.its(OneFlow).startFrom(JSON.stringify({ flows: { [id]: flow } }));
  },
);

When('it is added to flows with the ids {string}', (world: TFlowWorld, others: string) => {
  const ids = others.split(', ').filter((id) => id !== '');
  const one = world.its(OneFlow);
  one.id = one.flow.idAmong(ids.map((id) => ({ id })));
});

Then('its id is {string}', (world: TFlowWorld, id: string) => {
  expect(world.its(OneFlow).id).toBe(id);
});

// How a draft is written

Given('a draft of the flow that T-Flow shows Claude as an example', (world: TFlowWorld) => {
  const one = world.its(OneFlow);
  one.startFrom(EXAMPLE_FLOW);
  one.first = one.draft;
});

When('the draft is read again, as it is written', (world: TFlowWorld) => {
  const one = world.its(OneFlow);
  one.now = flowIn(one.draft.yaml);
});

Then('it is the same draft, word for word', (world: TFlowWorld) => {
  const one = world.its(OneFlow);
  expect(one.first).not.toBeNull();
  expect(one.draft).toEqual(one.first);
});

Then('it has {int} stages', (world: TFlowWorld, count: number) => {
  expect(world.its(OneFlow).draft.flow.stages).toHaveLength(count);
});

When('Claude writes this flow:', (world: TFlowWorld, yaml: DocString) => {
  world.its(OneFlow).startFrom(`${yaml}\n`);
});

Then('its draft is written as:', (world: TFlowWorld, yaml: DocString) => {
  expect(world.its(OneFlow).draft.yaml).toBe(`${yaml}\n`);
});

// What is no flow

When('T-Flow reads {string} as one flow', (world: TFlowWorld, yaml: string) => {
  world.its(OneFlow).reading = LoneFlow.read(yaml);
});

Then('it is refused with the problem {string}', (world: TFlowWorld, problem: string) => {
  expect(world.its(OneFlow).reading).toMatchObject({
    valid: false,
    problem: { issues: [problem] },
  });
});

// A flow of one repository

Given('a flow that a repository had for itself:', (world: TFlowWorld, yaml: DocString) => {
  world.its(OneFlow).startFrom(`${yaml}\n`);
});

When('it comes along from the repository {string}', (world: TFlowWorld, repository: string) => {
  const one = world.its(OneFlow);
  one.now = one.original.onlyFor(repository);
});

Then('it is written as:', (world: TFlowWorld, yaml: DocString) => {
  const { flow } = world.its(OneFlow);
  // The lines that go into the flows file, and those of a draft.
  expect(`flows:\n${flow.under('bug-fix').replace(/^(?=.)/gm, '  ')}`).toBe(`${yaml}\n`);
  expect(flow.draftAmong([]).yaml).toBe(`${yaml}\n`);
});

Then('it is for {string} alone', (world: TFlowWorld, repository: string) => {
  expect(world.its(OneFlow).draft.flow.repositories).toEqual([repository]);
});

Then('it is the same flow as before', (world: TFlowWorld) => {
  const { flow, original } = world.its(OneFlow);
  expect(flow.isSameAs(original)).toBe(true);
  expect(flow.draftAmong([])).toEqual(original.draftAmong([]));
});

Then('it is not the same flow as before', (world: TFlowWorld) => {
  const { flow, original } = world.its(OneFlow);
  expect(original.isSameAs(flow)).toBe(false);
});

Then(
  'it is the same flow as one that comes along from {string} again',
  (world: TFlowWorld, repository: string) => {
    const { flow, original } = world.its(OneFlow);
    expect(flow.isSameAs(original.onlyFor(repository))).toBe(true);
  },
);
