import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SortedWork } from './sorted-work';

// The board by itself, with no server and no page: how it sorts the work it is given.

Given('this work, which waits on the human:', (world: TFlowWorld, table: DataTable) => {
  for (const [title = '', state = '', waited = ''] of table.rows()) {
    world.its(SortedWork).add(title, state, Number(waited));
  }
});

Given('this work, in the order in which it was added:', (world: TFlowWorld, table: DataTable) => {
  for (const [title = '', state = ''] of table.rows()) world.its(SortedWork).add(title, state);
});

Given(
  'work {string} that was finished {int} minute(s) before noon',
  (world: TFlowWorld, title: string, minutes: number) => {
    world.its(SortedWork).addFinished(title, minutes);
  },
);

Given(
  'work {string} that was finished {int} hours before noon',
  (world: TFlowWorld, title: string, hours: number) => {
    world.its(SortedWork).addFinished(title, hours * 60);
  },
);

When('{string} comes to wait on the human', (world: TFlowWorld, title: string) => {
  world.its(SortedWork).comesToWait(title);
});

When('the board sorts it', (world: TFlowWorld) => {
  world.its(SortedWork).sort();
});

When('the board sorts it at noon', (world: TFlowWorld) => {
  world.its(SortedWork).sort();
});

When('the app is opened at noon, and the board sorts it at once', (world: TFlowWorld) => {
  world.its(SortedWork).sortAtOnce();
});

Then('{string} lists, from the top:', (world: TFlowWorld, section: string, table: DataTable) => {
  expect(world.its(SortedWork).titlesIn(section)).toEqual(table.raw().flat());
});

Then('{string} lists nothing', (world: TFlowWorld, section: string) => {
  expect(world.its(SortedWork).titlesIn(section)).toEqual([]);
});

Then('the work that was done earlier is, from the top:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(SortedWork).titlesIn('done earlier')).toEqual(table.raw().flat());
});
