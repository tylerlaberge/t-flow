import { type DataTable, type DocString, Given, When } from 'quickpickle';
import { expect } from 'vitest';
import type { StepSketch } from '../../flow/flow-sketch.js';
import { SketchedFlows } from '../sketched-flows.js';
import type { TFlowWorld } from '../t-flow-world.js';

// Which flows there are, and the flows file as the developer writes it. The first five say what T-Flow
// starts with, so they come before a step that needs it started.

/** The one stage of a flow whose steps a scenario does not list. */
const AGENT_THEN_GATE: StepSketch[] = [
  {
    stage: 'Work',
    step: 'Do the work',
    by: 'agent',
    guidance: 'Do what the work says.',
    returnsTo: '',
  },
  {
    stage: 'Work',
    step: 'Look it over',
    by: 'human',
    guidance: 'You judge the result.',
    returnsTo: '',
  },
];

Given('there are no flows yet', (world: TFlowWorld) => {
  world.startsWith({ flows: null });
});

Given('the flows file says:', (world: TFlowWorld, written: DocString) => {
  world.startsWith({ flows: { written: `${written}\n` } });
});

Given('the flows file says {string}', (world: TFlowWorld, written: string) => {
  world.startsWith({ flows: { written } });
});

/** A column is a line of the flow in the file, by its name there. One that is empty is not in the file. */
Given(
  "these flows, each with a step of the agent's and then a gate:",
  (world: TFlowWorld, table: DataTable) => {
    for (const { flow: name = '', ...lines } of table.hashes()) {
      world.its(SketchedFlows).startWith({ name, lines, steps: AGENT_THEN_GATE });
    }
  },
);

Given(
  'the flow {string} with these steps:',
  (world: TFlowWorld, name: string, table: DataTable) => {
    const steps = table.hashes().map((row) => ({
      stage: row.stage ?? '',
      step: row.step ?? '',
      by: row.by ?? '',
      guidance: row.guidance ?? '',
      returnsTo: row['changes return to'] ?? '',
    }));
    world.its(SketchedFlows).startWith({ name, lines: {}, steps });
  },
);

/**
 * Every name is long: the stages are "Performance verification 1" and so on, their steps "Run the load profile
 * 1" and "Approve the load profile 1".
 */
Given(
  "the flow {string} of {int} stages, each with a step of the agent's and then a gate",
  (world: TFlowWorld, name: string, count: number) => {
    const steps = Array.from({ length: count }, (_, at) => at + 1).flatMap((at) => {
      const stage = `Performance verification ${at}`;
      return [
        {
          stage,
          step: `Run the load profile ${at}`,
          by: 'agent',
          guidance: 'Run it.',
          returnsTo: '',
        },
        { stage, step: `Approve the load profile ${at}`, by: 'human', guidance: '', returnsTo: '' },
      ];
    });
    world.its(SketchedFlows).startWith({ name, lines: {}, steps });
  },
);

// The developer edits the file while T-Flow runs.

When('the human saves the flows file like this:', async (world: TFlowWorld, written: DocString) => {
  const { project } = await world.tFlow();
  await project.writeFlows(`${written}\n`);
});

When('the human deletes the flows file', async (world: TFlowWorld) => {
  const { project } = await world.tFlow();
  await project.deleteFlows();
  expect(await project.home.exists('flows.yaml')).toBe(false);
});

/** The {word} is the name of a line in the file: `input`, `name`. */
When(
  'the human changes the {word} of the flow {string} to {string} in the flows file',
  async (world: TFlowWorld, line: string, flow: string, value: string) => {
    await world.its(SketchedFlows).change(flow, line, value);
  },
);

Given(
  'the human changed the {word} of the flow {string} to {string} in the flows file',
  async (world: TFlowWorld, line: string, flow: string, value: string) => {
    const sketched = world.its(SketchedFlows);
    await sketched.change(flow, line, value);
    await expect.poll(() => sketched.lineOf(flow, line)).toBe(value);
  },
);

// Work on one of the flows.

Given(
  'the work {string} on the flow {string}',
  async (world: TFlowWorld, description: string, name: string) => {
    const { api, project } = await world.tFlow();
    const flow = (await api.flows()).flows.find((one) => one.name === name);
    if (!flow) throw new Error(`There is no flow "${name}".`);
    const work = await api.in(project.id).addWork({ description, flow: flow.id });
    expect(work).toMatchObject({ title: description, flow: { name } });
    world.work.add(work);
  },
);
