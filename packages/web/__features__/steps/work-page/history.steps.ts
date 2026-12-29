import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';

// The tab "History": each cycle of the work, with what happened in it.

const cycleOf = async (world: TFlowWorld, cycle: number) =>
  (await world.app()).work.cycleOfHistory(cycle);

/** All of them. How a cycle stands is written beside its name, among the times of the day. */
Then('the history has these cycles, from the top:', async (world: TFlowWorld, table: DataTable) => {
  const { panel } = (await world.app()).work;
  const cycles = panel.getByRole('region', { name: /^Cycle \d+$/ });
  await expect(cycles).toHaveCount(table.rows().length);
  for (const [at, [name = '', standing = '']] of table.rows().entries()) {
    await expect(cycles.nth(at)).toHaveAccessibleName(name);
    await expect(cycles.nth(at).locator('header')).toContainText(standing);
  }
});

const TIME = '(\\d\\d:\\d\\d|.+ so far)';

const literally = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Every line of the cycle and no other: what happened, "handoff" where the line links to one, the time, and
 * then the whole of what the human wrote.
 */
Then(
  'cycle {int} of the history is, newest first:',
  async (world: TFlowWorld, cycle: number, table: DataTable) => {
    const lines = (await cycleOf(world, cycle)).getByRole('listitem');
    await expect(lines).toHaveText(
      table.hashes().map((line) => {
        const { 'what happened': what = '', 'links to': link = '', note = '' } = line;
        return new RegExp(`^${literally(what)}${literally(link)}${TIME}${literally(note)}$`);
      }),
    );
  },
);

When(
  'the human follows the link {string} of cycle {int} of the history',
  async (world: TFlowWorld, name: string, cycle: number) => {
    await (await cycleOf(world, cycle)).getByRole('link', { name }).click();
  },
);
