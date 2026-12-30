import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FlowRequest } from '../../../src/flows/flow-request.js';
import { ANY_FLOW } from './drafts.js';

// What a request for a flow says, line by line, where a scenario is about the repository it is made in.

/** The request that T-Flow writes for Claude. */
class Request {
  private text = '';

  madeIn(repository: string | null): void {
    this.text = new FlowRequest({ description: ANY_FLOW }, [], repository).text(null);
  }

  get lines(): string[] {
    if (this.text === '') throw new Error('No step before this one had Claude asked.');
    return this.text.split('\n');
  }
}

When(
  'Claude is asked for a flow by a human in the repository {string}',
  (world: TFlowWorld, repository: string) => {
    world.its(Request).madeIn(repository);
  },
);

When('Claude is asked for a flow by a human in no repository', (world: TFlowWorld) => {
  world.its(Request).madeIn(null);
});

When(
  'Claude is asked for a flow by a human in a repository that calls itself this, and {int} times {string} after it:',
  (world: TFlowWorld, times: number, more: string, name: DocString) => {
    world.its(Request).madeIn(`${name}${more.repeat(times)}`);
  },
);

Then('the request has the line {string} once', (world: TFlowWorld, line: string) => {
  expect(world.its(Request).lines.filter((one) => one === line)).toHaveLength(1);
});

Then('the request does not say {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(Request).lines.filter((line) => line.includes(words))).toEqual([]);
});

Then(
  'the request has a line of less than {int} characters that begins with {string} and ends with {string}',
  (world: TFlowWorld, most: number, start: string, end: string) => {
    const [line = ''] = world.its(Request).lines.filter((one) => one.startsWith(start));
    expect(line).not.toBe('');
    expect(line.length).toBeLessThan(most);
    expect(line.endsWith(end)).toBe(true);
  },
);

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
