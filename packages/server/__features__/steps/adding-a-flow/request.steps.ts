import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then } from 'quickpickle';
import { expect } from 'vitest';

// What a request for a flow leaves out.

Then(
  'what Claude was asked last does not contain {string}',
  async (world: TFlowWorld, text: string) => {
    const { flowWriter } = await world.tFlow();
    expect(await flowWriter.lastAsked()).not.toContain(text);
  },
);

Then(
  'what Claude was asked last contains none of these, in capitals or not:',
  async (world: TFlowWorld, table: DataTable) => {
    const { flowWriter } = await world.tFlow();
    const asked = (await flowWriter.lastAsked()).toLowerCase();
    for (const [words = ''] of table.raw()) expect(asked).not.toContain(words.toLowerCase());
  },
);
