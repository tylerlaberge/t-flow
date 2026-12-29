import { expect } from '@playwright/test';
import { ClaudesAnswers } from '@t-flow/testing/features/claudes-answers';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { BUG_FIX, BUG_FIX_WITH_A_GATE_ON_THE_TEST } from '@t-flow/testing/flow/written-flows';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { formOf, openForm } from './the-form';

// The Add a flow form while Claude writes, and the flow that it then shows.

/** How the human describes the flow, wherever a scenario begins after that. */
const A_BUG_FIX = 'A bug fix. I look the fix over.';
const A_GATE_ON_THE_TEST = 'I want to approve the test before the fix.';

async function askForAGate(world: TFlowWorld): Promise<void> {
  const form = await formOf(world);
  await form.changes.fill(A_GATE_ON_THE_TEST);
  await form.rewrite.click();
}

async function isAtWork(world: TFlowWorld): Promise<void> {
  const { flowWriter } = await world.tFlow();
  await expect.poll(() => flowWriter.waiting()).toBe(1);
}

Given(
  'the human described a flow in the form, and Claude is writing it',
  async (world: TFlowWorld) => {
    await openForm(world);
    await (await formOf(world)).describe(A_BUG_FIX);
    await isAtWork(world);
  },
);

Given(
  'the Add a flow form shows the flow "Bug fix", which Claude wrote',
  async (world: TFlowWorld) => {
    await world.its(ClaudesAnswers).write(BUG_FIX);
    await openForm(world);
    const form = await formOf(world);
    await form.describe(A_BUG_FIX);
    await expect(form.draft.getByRole('heading', { name: 'Bug fix' })).toBeVisible();
  },
);

Given(
  'the human asked in the form for a gate on the test, and Claude is writing it',
  async (world: TFlowWorld) => {
    await askForAGate(world);
    await isAtWork(world);
  },
);

Given(
  'Claude wrote the flow again in the form, with a gate "Approve the test"',
  async (world: TFlowWorld) => {
    await world.its(ClaudesAnswers).write(BUG_FIX_WITH_A_GATE_ON_THE_TEST);
    await askForAGate(world);
    await expect((await formOf(world)).step('Approve the test')).toBeVisible();
  },
);

When(
  'the human describes/described in the form {string}',
  async (world: TFlowWorld, words: string) => {
    await (await formOf(world)).describe(words);
  },
);

When('the human asks in the form for a gate on the test', async (world: TFlowWorld) => {
  await askForAGate(world);
});

When(
  'Claude writes the flow "Bug fix" again, with a gate "Approve the test"',
  async (world: TFlowWorld) => {
    await world.its(ClaudesAnswers).write(BUG_FIX_WITH_A_GATE_ON_THE_TEST);
  },
);

/** The server ends in one blow, and the app has seen that it is gone. */
When('T-Flow can no longer be reached', async (world: TFlowWorld) => {
  const { server } = await world.tFlow();
  await server.kill();
  await expect((await world.app()).linkLost).toBeVisible();
});

Then('the Add a flow form says that Claude is writing', async (world: TFlowWorld) => {
  await expect((await formOf(world)).writing).toHaveText('Claude is writing the flow…');
});

Then('the Add a flow form shows no flow', async (world: TFlowWorld) => {
  const form = await formOf(world);
  await expect(form.dialog).toBeVisible();
  await expect(form.draft).toHaveCount(0);
});

Then('the Add a flow form shows the flow {string}', async (world: TFlowWorld, name: string) => {
  await expect((await formOf(world)).draft.getByRole('heading', { name })).toBeVisible();
});

Then('the flow in the form says each of these:', async (world: TFlowWorld, table: DataTable) => {
  const { draft } = await formOf(world);
  for (const [words = ''] of table.raw()) await expect(draft).toContainText(words);
});

Then('the flow in the form has the step {string}', async (world: TFlowWorld, step: string) => {
  await expect((await formOf(world)).step(step)).toBeVisible();
});

/** Who does a step, its name, what the agent is told or the human judges, and where changes return. */
const COLUMNS = 4;

/** Every step, in as many of these columns as the table has, from the first. */
Then(
  'the table of the flow in the form has these steps, in this order:',
  async (world: TFlowWorld, table: DataTable) => {
    const { steps } = await formOf(world);
    const rows = table.rows();
    await expect(steps).toHaveCount(rows.length);
    for (const [at, row] of rows.entries()) {
      const cells = steps.nth(at).getByRole('cell');
      // The first step of a stage has the stage in a cell before the others.
      const first = (await cells.count()) - COLUMNS;
      for (const [index, words] of row.entries()) {
        await expect(cells.nth(first + index)).toHaveText(words);
      }
    }
  },
);

Then(
  'the timeline of the flow in the form is named {string}',
  async (world: TFlowWorld, name: string) => {
    await expect((await formOf(world)).timeline.all).toHaveAccessibleName(name);
  },
);

Then('it has these stages, in this order:', async (world: TFlowWorld, table: DataTable) => {
  await expect((await formOf(world)).timeline.stageNames).toHaveText(table.raw().flat());
});

Then('it has these steps, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const { nodes } = (await formOf(world)).timeline;
  const names = table.raw().flat();
  await expect(nodes).toHaveCount(names.length);
  for (const [at, name] of names.entries()) await expect(nodes.nth(at)).toHaveAccessibleName(name);
});

// What went wrong

Then('the Add a flow form tells the problem {string}', async (world: TFlowWorld, words: string) => {
  await expect((await formOf(world)).problem).toContainText(words);
});

Then(
  'the only thing that it lists as wrong is {string}',
  async (world: TFlowWorld, issue: string) => {
    await expect((await formOf(world)).problem.getByRole('listitem')).toHaveText([issue]);
  },
);

Then('the Add a flow form tells no problem', async (world: TFlowWorld) => {
  const form = await formOf(world);
  await expect(form.dialog).toBeVisible();
  await expect(form.problem).toHaveCount(0);
});
