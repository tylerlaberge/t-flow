import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { LargeBoard } from './large-board.js';

// A board far larger than any that a person fills.

Given(
  'a board with {int} pieces of work in the queue, each with {int} files',
  (world: TFlowWorld, works: number, files: number) => {
    world.its(LargeBoard).fill(works, files);
  },
);

When(
  'the board is listed whole, and the files, the handoffs and the unread messages of each piece of work are read',
  (world: TFlowWorld) => {
    world.its(LargeBoard).read();
  },
);

Then('that takes less than {int} seconds', (world: TFlowWorld, seconds: number) => {
  expect(world.its(LargeBoard).milliseconds).toBeLessThan(seconds * 1_000);
});

/** The numbers of the queue begin with 1. */
Then(
  'all {int} are listed in the order of the queue, each with its number there and its {int} files',
  (world: TFlowWorld, works: number, files: number) => {
    const { listed } = world.its(LargeBoard);
    expect(listed).toHaveLength(works);
    expect(
      listed.filter(
        ({ queuePosition, attachments }, nth) => queuePosition !== nth + 1 || attachments !== files,
      ),
    ).toEqual([]);
  },
);

Then('each had its {int} files read', (world: TFlowWorld, files: number) => {
  const { filesRead } = world.its(LargeBoard);
  expect(new Set(filesRead)).toEqual(new Set([files]));
});
