import { ClaudesAnswers } from '@t-flow/testing/features/claudes-answers';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { BUG_FIX } from '@t-flow/testing/flow/written-flows';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { EXAMPLE_FLOW } from '../../../src/flows/example-flow.js';
import { Drafts } from './drafts.js';

// The human describes a flow, and has the draft of it that Claude wrote.

const draftOf = (world: TFlowWorld) => world.its(Drafts).draft;

async function draftFrom(world: TFlowWorld, answer: string, description?: string): Promise<void> {
  await world.its(ClaudesAnswers).write(answer);
  await world.its(Drafts).describe(description);
}

/** The flow "Bug fix", marked by Claude as the default, which it is told never to do. */
const MARKED_AS_DEFAULT = BUG_FIX.replace(
  '    name: Bug fix\n',
  '    name: Bug fix\n    default: true\n',
);

Given('the human has the draft "Bug fix"', async (world: TFlowWorld) => {
  await draftFrom(world, BUG_FIX);
  expect(draftOf(world).flow.name).toBe('Bug fix');
});

Given(
  'the human has a draft of the flow "Bug fix", described as {string}',
  async (world: TFlowWorld, description: string) => {
    await draftFrom(world, BUG_FIX, description);
    expect(draftOf(world).flow.name).toBe('Bug fix');
  },
);

Given(
  'the human has a draft that is written as:',
  async (world: TFlowWorld, written: DocString) => {
    await draftFrom(world, `${written}\n`);
    expect(draftOf(world).yaml).toBe(`${written}\n`);
  },
);

Given(
  'the human has a draft of the flow that T-Flow shows Claude as an example',
  async (world: TFlowWorld) => {
    await draftFrom(world, EXAMPLE_FLOW);
    const { flowWriter } = await world.tFlow();
    expect(await flowWriter.lastAsked()).toContain(EXAMPLE_FLOW);
  },
);

Given(
  'Claude will write the flow "Bug fix" with "default: true" in it',
  async (world: TFlowWorld) => {
    expect(MARKED_AS_DEFAULT).toContain('default: true');
    await world.its(ClaudesAnswers).write(MARKED_AS_DEFAULT);
  },
);

Given('the human has the draft of that', async (world: TFlowWorld) => {
  await world.its(Drafts).describe();
});

Given('the human described a flow, and Claude is at work on it', async (world: TFlowWorld) => {
  await world.its(Drafts).beginToAsk();
  const { flowWriter } = await world.tFlow();
  await expect.poll(() => flowWriter.waiting()).toBe(1);
});

When('the human describes a flow', async (world: TFlowWorld) => {
  await world.request.send(world.its(Drafts).describe());
});

When('the human describes the flow {string}', async (world: TFlowWorld, description: string) => {
  await world.request.send(world.its(Drafts).describe(description));
});

When('the human describes a flow in no characters at all', async (world: TFlowWorld) => {
  await world.request.send(world.its(Drafts).describe(''));
});

When('the human describes a flow in spaces and a line break alone', async (world: TFlowWorld) => {
  await world.request.send(world.its(Drafts).describe('   \n  '));
});

When('the human describes a flow in {int} characters', async (world: TFlowWorld, count: number) => {
  await world.request.send(world.its(Drafts).describe('x'.repeat(count)));
});

When(
  'the human asks for this change to the draft: {string}',
  async (world: TFlowWorld, changes: string) => {
    await world.request.send(world.its(Drafts).change(changes));
  },
);

When('the human asks for a change to the draft in spaces alone', async (world: TFlowWorld) => {
  await world.request.send(world.its(Drafts).change('  '));
});

When('Claude writes the flow "Bug fix"', async (world: TFlowWorld) => {
  await world.its(ClaudesAnswers).write(BUG_FIX);
  await world.its(Drafts).waitForClaude();
});

When('the human goes away', (world: TFlowWorld) => {
  world.its(Drafts).goAway();
});

Then('the draft is called {string}', (world: TFlowWorld, name: string) => {
  expect(draftOf(world).flow.name).toBe(name);
});

Then('the draft is for this: {string}', (world: TFlowWorld, description: string) => {
  expect(draftOf(world).flow.description).toBe(description);
});

Then('the draft takes a link', (world: TFlowWorld) => {
  expect(draftOf(world).flow.input).toBe('link');
});

Then('the draft takes a description', (world: TFlowWorld) => {
  expect(draftOf(world).flow.input).toBe('description');
});

Then('the draft is/was the default', (world: TFlowWorld) => {
  expect(draftOf(world).flow.default).toBe(true);
});

Then('the draft is not the default', (world: TFlowWorld) => {
  expect(draftOf(world).flow.default).toBe(false);
});

/** Every step in its order, in the columns that the table has. */
Then('the steps of the draft are:', (world: TFlowWorld, table: DataTable) => {
  const [columns = []] = table.raw();
  const steps = draftOf(world).flow.stages.flatMap((stage) =>
    stage.steps.map(
      (step): Record<string, string> => ({
        stage: stage.name,
        step: step.name,
        by: step.by,
        guidance: step.guidance,
        'changes return to': step.changesReturnTo ?? 'nowhere',
      }),
    ),
  );
  expect(
    steps.map((step) => Object.fromEntries(columns.map((column) => [column, step[column]]))),
  ).toEqual(table.hashes());
});

Then('the draft is written as:', (world: TFlowWorld, written: DocString) => {
  expect(draftOf(world).yaml).toBe(`${written}\n`);
});

Then('the draft is written just as Claude wrote it', (world: TFlowWorld) => {
  expect(draftOf(world).yaml).toBe(world.its(ClaudesAnswers).last);
});

Then('the draft is not written with the word {string}', (world: TFlowWorld, word: string) => {
  expect(draftOf(world).yaml).not.toContain(word);
});

Then('the refusal says {string}', (world: TFlowWorld, words: string) => {
  expect(world.request.refusal.message).toContain(words);
});

Then(
  'the only problem that the refusal names is {string}',
  (world: TFlowWorld, problem: string) => {
    expect(world.request.refusal.issues).toEqual([problem]);
  },
);

Then(
  'what Claude was asked first contains none of these:',
  async (world: TFlowWorld, table: DataTable) => {
    const { flowWriter } = await world.tFlow();
    const [first] = await flowWriter.asked();
    expect(first).toBeDefined();
    for (const [text] of table.raw()) expect(first).not.toContain(text);
  },
);
