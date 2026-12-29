import { expect } from '@playwright/test';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then } from 'quickpickle';

// The model that a row of the board names, which is the one that its agent runs with.

const rowOf = async (world: TFlowWorld, title: string) => (await world.app()).board.row(title);

Then(
  'the row {string} names the model {string}',
  async (world: TFlowWorld, title: string, name: string) => {
    await expect((await rowOf(world, title)).model(name)).toBeVisible();
  },
);

Then(
  'the row {string} names the model {string}, and {string} no more',
  async (world: TFlowWorld, title: string, name: string, before: string) => {
    const row = await rowOf(world, title);
    await expect(row.model(name)).toBeVisible();
    await expect(row.model(before)).toBeHidden();
  },
);
