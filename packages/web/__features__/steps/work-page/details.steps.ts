import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then } from 'quickpickle';

// The tab "Details": what the work is, what its agent is on, its facts, and how long it took.

const pageOf = async (world: TFlowWorld) => (await world.app()).work;

/** The whole description: its first line is the title. */
Given('an agent at work on this:', async (world: TFlowWorld, description: DocString) => {
  const { api } = await world.tFlow();
  const work = await api.addWork({ description: `${description}` });
  expect(work.state).toBe('working');
  world.work.add(work);
});

Given(
  'that agent has used {int} tokens in and {int} out, for {float} dollars',
  async (world: TFlowWorld, inputTokens: number, outputTokens: number, costUsd: number) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).reports({ inputTokens, outputTokens, costUsd });
  },
);

Then('the details say of the work {string}', async (world: TFlowWorld, words: string) => {
  await expect((await pageOf(world)).details('The work')).toContainText(words);
});

Then('the details have these facts:', async (world: TFlowWorld, table: DataTable) => {
  for (const [name = '', value = ''] of table.raw()) {
    await expect((await pageOf(world)).fact(name)).toHaveText(value);
  }
});

Then('the details name the folder of its worktree', async (world: TFlowWorld) => {
  const { worktree } = await world.workNow();
  if (!worktree) throw new Error('The work has no worktree.');
  await expect((await pageOf(world)).fact('Worktree')).toContainText(worktree);
});

Then(
  'the details say that its agent is on {string} now',
  async (world: TFlowWorld, step: string) => {
    await expect((await pageOf(world)).details('Now')).toContainText(step);
  },
);

/** All of its items, in their order, under what it says of the whole list. */
Then(
  'the details have the todo list {string}, with these items:',
  async (world: TFlowWorld, name: string, table: DataTable) => {
    const { todoList } = await pageOf(world);
    await expect(todoList).toHaveAccessibleName(name);
    await expect(todoList.getByRole('listitem')).toHaveText(table.raw().flat());
  },
);

/** Its columns first. "{time}" stands for any time that passed: `12s`, `4m`, `1h 31m`. */
Then(
  'the details have this table of the time that the cycle took:',
  async (world: TFlowWorld, table: DataTable) => {
    const time = (await pageOf(world)).details('Time, this cycle');
    const [columns = [], ...rows] = table.raw();
    await expect(time.getByRole('columnheader')).toHaveText(columns);
    const drawn = time.getByRole('row');
    await expect(drawn).toHaveCount(rows.length + 1);
    for (const [at, cells] of rows.entries()) {
      const row = drawn.nth(at + 1).getByRole('cell');
      const words = cells.map((cell) => (cell === '{time}' ? /^(\d+s|\d+m|\d+h \d\dm)$/ : cell));
      await expect(row).toHaveText(words);
    }
  },
);
