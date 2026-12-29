import { readFile } from 'node:fs/promises';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';
import { type DataTable, type DocString, Then } from 'quickpickle';
import { expect } from 'vitest';

Then(
  'the last thing its agent was told contains each of these:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    const told = await agents.of(world.work).lastTold();
    for (const [text] of table.raw()) expect(told).toContain(text);
  },
);

/** Each after the one before it, with anything between them. */
Then(
  'the last thing its agent was told contains, one after the other:',
  async (world: TFlowWorld, table: DataTable) => {
    const { agents } = await world.tFlow();
    let rest = await agents.of(world.work).lastTold();
    for (const [text = ''] of table.raw()) {
      expect(rest).toContain(text);
      rest = rest.slice(rest.indexOf(text) + text.length);
    }
  },
);

Then(
  'the last thing its agent was told begins with:',
  async (world: TFlowWorld, words: DocString) => {
    const { agents } = await world.tFlow();
    const told = await agents.of(world.work).lastTold();
    expect(told.slice(0, words.length)).toBe(`${words}`);
  },
);

Then(
  'the last thing its agent was told does not contain {string}',
  async (world: TFlowWorld, text: string) => {
    const { agents } = await world.tFlow();
    expect(await agents.of(world.work).lastTold()).not.toContain(text);
  },
);

/** The path it was told is opened, and has to lead to the very file. */
Then(
  'its agent was told where to read {string}, and the file is there',
  async (world: TFlowWorld, name: string) => {
    const { agents } = await world.tFlow();
    const told = await agents.of(world.work).lastTold();
    const path = told
      .split('\n')
      .find((line) => line.startsWith(`- ${name}: `))
      ?.slice(`- ${name}: `.length);
    expect(path).toBeDefined();
    const samples = new SampleFiles();
    expect(await readFile(path ?? '')).toEqual(await samples.bytes(samples.path(name)));
  },
);
