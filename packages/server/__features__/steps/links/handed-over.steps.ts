import type { Work, WorkLink } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';

async function handsOver(world: TFlowWorld, url: string, label: string): Promise<void> {
  const { agents } = await world.tFlow();
  await agents.of(world.work).handsOver({ title: 'Built', links: [{ label, url }] });
}

When(
  'its agent hands over the link {string}, with the label {string}',
  (world: TFlowWorld, url: string, label: string) => handsOver(world, url, label),
);

When(
  'its agent hands over the link {string}, with a label of {int} times {string}',
  (world: TFlowWorld, url: string, times: number, text: string) =>
    handsOver(world, url, text.repeat(times)),
);

/** What a link says in the columns that a table has. */
function asIn(table: DataTable, link: WorkLink): Record<string, string> {
  const told: Record<string, string | null> = { ...link };
  const [columns = []] = table.raw();
  return Object.fromEntries(columns.map((column) => [column, told[column] ?? '']));
}

/** All of its links, the first linked first. */
Then('the links of the work are:', async (world: TFlowWorld, table: DataTable) => {
  const { links }: Work = await world.workNow();
  expect(links.map((link) => asIn(table, link))).toEqual(table.hashes());
});

Then(
  'the one link of the work is called {int} times {string}, and then {string}',
  async (world: TFlowWorld, times: number, text: string, end: string) => {
    const { links } = await world.workNow();
    expect(links.map(({ name }) => name)).toEqual([`${text.repeat(times)}${end}`]);
  },
);
