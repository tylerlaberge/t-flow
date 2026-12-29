import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';

// Where the work changed hands: the marks across the session, what the agent was told, and what it handed
// over. The agent's todo list, which stands under the session, is here too.

const session = async (world: TFlowWorld) => (await world.app()).work.session;

/** All of the words of the mark, but for the time of day that stands after them. */
function markOf(words: string): RegExp {
  return new RegExp(`^${words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\d\\d:\\d\\d`);
}

Then('the session has the mark {string}', async (world: TFlowWorld, words: string) => {
  await expect((await session(world)).marker(markOf(words))).toBeVisible();
});

Then(
  'the session has the mark {string}, with the note {string}',
  async (world: TFlowWorld, words: string, note: string) => {
    const mark = (await session(world)).marker(markOf(words));
    await expect(mark).toBeVisible();
    await expect(mark.getByText(note, { exact: true })).toBeVisible();
  },
);

When(
  'the human presses {string} at the mark {string}',
  async (world: TFlowWorld, button: string, words: string) => {
    const mark = (await session(world)).marker(markOf(words));
    await mark.getByRole('button', { name: button, exact: true }).click();
  },
);

When(
  'the human opens what the agent was told at {string}',
  async (world: TFlowWorld, step: string) => {
    await (await session(world)).told(step).locator('summary').click();
  },
);

When(
  'the human presses {string} on the card of the handoff {string}',
  async (world: TFlowWorld, button: string, title: string) => {
    await (await session(world)).handedOff(title).getByRole('button', { name: button }).click();
  },
);

// The todo list

/** `Todo 1/3: Cap a replay`: how many are done, of how many, and the one it is at. */
Then('the line of the todo list is {string}', async (world: TFlowWorld, line: string) => {
  await expect((await session(world)).todoStrip).toHaveAccessibleName(line);
});

When('the human opens the todo list', async (world: TFlowWorld) => {
  await (await session(world)).todoStrip.locator('summary').click();
});

Then('the todo list has, in this order:', async (world: TFlowWorld, table: DataTable) => {
  const items = (await session(world)).todoStrip.getByRole('listitem');
  await expect(items).toHaveText(table.raw().flat());
  for (const item of await items.all()) await expect(item).toBeVisible();
});

Then('there is no todo list under the session', async (world: TFlowWorld) => {
  const { log, todoStrip } = await session(world);
  await expect(log).toBeVisible();
  await expect(todoStrip).toBeHidden();
});
