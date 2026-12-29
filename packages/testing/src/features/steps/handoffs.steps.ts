import { type DataTable, type DocString, Given } from 'quickpickle';
import { handedOverIn } from '../handed-over.js';
import type { TFlowWorld } from '../t-flow-world.js';

// What an agent hands over at the end of a step. "Its agent" is that of the work spoken of last.

/** A row each for its title, its brief, its summary and any links. */
Given('its agent handed/hands over this:', async (world: TFlowWorld, table: DataTable) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).handsOver(handedOverIn(table));
});

Given(
  'its agent handed/hands over {string}, with this summary:',
  async (world: TFlowWorld, title: string, summary: DocString) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).handsOver({ title, summary: `${summary}` });
  },
);

Given(
  'its agent handed/hands over {string}, with these files of its worktree:',
  async (world: TFlowWorld, title: string, table: DataTable) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).handsOver({ title, attachments: table.raw().flat() });
  },
);

/** A summary far longer than any window is high. */
Given(
  'its agent handed/hands over {string}, with a summary of {int} paragraphs, the last of them {string}',
  async (world: TFlowWorld, title: string, count: number, last: string) => {
    const { agents } = await world.tFlow();
    const paragraphs = Array.from({ length: count - 1 }, () => 'A long line of the plan.');
    const summary = [...paragraphs, last].join('\n\n');
    await agents.of(world.work).handsOver({ title, summary });
  },
);
