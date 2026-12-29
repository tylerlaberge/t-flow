import { expect, type Locator } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';

// The tool calls of an agent, and its thoughts, each a line in the session that opens. A call goes by its
// tool and what it was called with: "Bash pnpm lint".

const session = async (world: TFlowWorld) => (await world.app()).work.session;

/** Clicks the line of something that opens, which has to stand the other way before. */
async function turnTo(fold: Locator, to: 'open' | 'shut'): Promise<void> {
  const isOpen = (yes: boolean) => expect(fold).toHaveJSProperty('open', yes);
  await isOpen(to === 'shut');
  await fold.locator('summary').first().click();
  await isOpen(to === 'open');
}

Given('the human opened/opens the tool call {string}', async (world: TFlowWorld, call: string) =>
  turnTo((await session(world)).tool(call), 'open'),
);

When('the human shuts the tool call {string}', async (world: TFlowWorld, call: string) =>
  turnTo((await session(world)).tool(call), 'shut'),
);

/** All that the line says, after the call itself. */
Then(
  'the line of the tool call {string} ends with {string}',
  async (world: TFlowWorld, call: string, outcome: string) => {
    const line = (await session(world)).toolLine(call);
    await expect(line).toHaveText(`${call} ${outcome}`);
  },
);

Then(
  'inside of the tool call {string} the human sees the call {string}',
  async (world: TFlowWorld, outer: string, inner: string) => {
    const inside = (await session(world)).tool(outer).getByRole('group', { name: inner });
    await expect(inside).toBeVisible();
  },
);

Then(
  'the call {string} is folded away inside of {string}',
  async (world: TFlowWorld, inner: string, outer: string) => {
    const call = (await session(world)).tool(outer);
    await expect(call).toBeVisible();
    await expect(call.getByText(inner)).toBeHidden();
  },
);

/** Every line of it, in its order. What kind each is, a screen reader reads out too. */
Then(
  'the changes to {string} are shown as these lines:',
  async (world: TFlowWorld, path: string, table: DataTable) => {
    const diff = (await session(world)).diff(path);
    await expect(diff).toBeVisible();
    const rows = table.hashes().map(({ line = '', 'read out as': name = '' }) => ({ line, name }));
    await expect(diff.getByRole('row')).toHaveCount(rows.length);
    for (const [place, { line, name }] of rows.entries()) {
      const row = diff.getByRole('row').nth(place);
      await expect(row.getByRole('cell').last()).toHaveText(line);
      if (name !== '') await expect(row).toHaveAccessibleName(name);
    }
  },
);

// Several calls in one line

Then(
  'the session has folded the calls into the line {string}',
  async (world: TFlowWorld, line: string) => {
    await expect((await session(world)).foldedCalls).toHaveText(line);
  },
);

When('the human opens that line', async (world: TFlowWorld) => {
  await (await session(world)).foldedCalls.click();
});

Then('the session shows each of these tool calls:', async (world: TFlowWorld, table: DataTable) => {
  const { log } = await session(world);
  for (const [call = ''] of table.raw()) {
    await expect(log.getByRole('group', { name: call, exact: true })).toBeVisible();
  }
});

// What it thought

When(
  'the human opens the thought that took {int} seconds',
  async (world: TFlowWorld, seconds: number) =>
    turnTo((await session(world)).thought(seconds), 'open'),
);

Then(
  'the session has a line for a thought that took {int} seconds',
  async (world: TFlowWorld, seconds: number) => {
    await expect((await session(world)).thought(seconds).locator('summary')).toBeVisible();
  },
);
