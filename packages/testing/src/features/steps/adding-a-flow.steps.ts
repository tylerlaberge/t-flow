import { type DataTable, type DocString, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import {
  BUG_FIX,
  BUG_FIX_WITH_A_GATE_ON_THE_TEST,
  NAMES_REPOSITORIES,
  NOT_YAML,
  RETURNS_NOWHERE,
  SPIKE,
  STAGE_WITH_NO_STEPS,
  TRIAGE,
  TWO_FLOWS,
} from '../../flow/written-flows.js';
import { ClaudesAnswers } from '../claudes-answers.js';
import { FlowsFileBefore } from '../flows-file-before.js';
import type { TFlowWorld } from '../t-flow-world.js';

// Claude as the writer of flows. What it writes is said before it is asked: each of these is its answer to
// the next request that has none yet. Its first answer comes first.

const answers = (world: TFlowWorld, text: string) => world.its(ClaudesAnswers).write(text);

Given('Claude will answer with:', (world: TFlowWorld, text: DocString) =>
  answers(world, `${text}\n`),
);

Given('Claude will write the flow "Bug fix"', (world: TFlowWorld) => answers(world, BUG_FIX));

Given(
  'Claude will write the flow "Bug fix" again, with a gate "Approve the test"',
  (world: TFlowWorld) => answers(world, BUG_FIX_WITH_A_GATE_ON_THE_TEST),
);

Given('Claude will write a flow that says "input: link"', (world: TFlowWorld) => {
  expect(TRIAGE).toContain('\n    input: link\n');
  return answers(world, TRIAGE);
});

Given('Claude will write a flow that names no input', (world: TFlowWorld) => {
  expect(SPIKE).not.toContain('input');
  return answers(world, SPIKE);
});

Given('Claude will answer with text that is not YAML', (world: TFlowWorld) =>
  answers(world, NOT_YAML),
);

Given('Claude will answer with a flow whose stage has no steps', (world: TFlowWorld) =>
  answers(world, STAGE_WITH_NO_STEPS),
);

Given(
  'Claude will answer with a flow that sends changes to a stage it does not have',
  (world: TFlowWorld) => answers(world, RETURNS_NOWHERE),
);

Given('Claude will answer with a flow that names repositories', (world: TFlowWorld) => {
  expect(NAMES_REPOSITORIES).toContain('\n    repositories: [switchyard]\n');
  return answers(world, NAMES_REPOSITORIES);
});

Given('Claude will answer with two flows', (world: TFlowWorld) => answers(world, TWO_FLOWS));

Given('Claude cannot be asked: {string}', async (world: TFlowWorld, why: string) => {
  const { flowWriter } = await world.tFlow();
  await flowWriter.fails(why);
});

// What Claude was asked.

Then('Claude was asked for a flow {int} time(s)', async (world: TFlowWorld, times: number) => {
  const { flowWriter } = await world.tFlow();
  expect(await flowWriter.asked()).toHaveLength(times);
});

Then('Claude was asked for no flow', async (world: TFlowWorld) => {
  const { flowWriter } = await world.tFlow();
  expect(await flowWriter.asked()).toEqual([]);
});

/** It may take a moment until a request that nobody waits for has ended. */
Then('Claude is at work on no flow', async (world: TFlowWorld) => {
  const { flowWriter } = await world.tFlow();
  await expect.poll(() => flowWriter.waiting()).toBe(0);
});

Then('what Claude was asked last contains {string}', async (world: TFlowWorld, text: string) => {
  const { flowWriter } = await world.tFlow();
  expect(await flowWriter.lastAsked()).toContain(text);
});

Then(
  'what Claude was asked last contains each of these:',
  async (world: TFlowWorld, table: DataTable) => {
    const { flowWriter } = await world.tFlow();
    const asked = await flowWriter.lastAsked();
    for (const [text] of table.raw()) expect(asked).toContain(text);
  },
);

// The flows file, which nothing but an added flow changes.

Then('the flows file is as it was', (world: TFlowWorld) =>
  world.its(FlowsFileBefore).isUnchanged(),
);

Given(
  'the human saved this as the flows file, and it is not valid:',
  async (world: TFlowWorld, text: DocString) => {
    const { project, api } = await world.tFlow();
    await project.writeFlows(`${text}\n`);
    await expect.poll(async () => (await api.flows()).problem).not.toBeNull();
  },
);
