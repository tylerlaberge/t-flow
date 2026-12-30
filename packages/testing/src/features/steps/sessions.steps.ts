import { type DataTable, type DocString, Given } from 'quickpickle';
import { expect } from 'vitest';
import type { Todo } from '../../agent/puppet-agent.js';
import type { TFlowWorld } from '../t-flow-world.js';
import { outcomeIn, ToolCalls } from '../tool-calls.js';

// What an agent does while it works. "Its agent" is that of the work spoken of last. A tool call is
// written as T-Flow shows it, the tool first: "Bash pnpm lint".

Given('its agent said/says {string}', async (world: TFlowWorld, text: string) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).says(text);
});

/** `Line 1 of 80.`, `Line 2 of 80.` and so on. */
Given(
  'its agent said {int} lines, from {string} to {string}',
  async (world: TFlowWorld, count: number, first: string, last: string) => {
    expect([first, last]).toEqual([`Line 1 of ${count}.`, `Line ${count} of ${count}.`]);
    const { agents } = await world.tFlow();
    await agents.of(world.work).saysLines(count);
  },
);

Given(
  'its agent thought/thinks for {int} seconds: {string}',
  async (world: TFlowWorld, seconds: number, thought: string) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).thinks(seconds, thought);
  },
);

const TODO_STATES: readonly Todo['state'][] = ['done', 'current', 'pending'];

/** All of the list, which takes the place of the one before it. */
Given('its agent wrote/writes this todo list:', async (world: TFlowWorld, table: DataTable) => {
  const { agents } = await world.tFlow();
  const items = table.hashes().map(({ item: text = '', state: word = '' }) => {
    const state = TODO_STATES.find((one) => one === word);
    if (state === undefined) throw new Error(`Nothing on a todo list is ever "${word}".`);
    return { text, state };
  });
  await agents.of(world.work).plans(items);
});

// Its tool calls

Given('its agent started/starts the tool call {string}', (world: TFlowWorld, call: string) =>
  world.its(ToolCalls).start(call),
);

Given('that tool call ended/ends', (world: TFlowWorld) => world.its(ToolCalls).finish());

Given('that tool call ended/ends with the result {string}', (world: TFlowWorld, result: string) =>
  world.its(ToolCalls).finish({ result }),
);

Given('that tool call ended/ends like this:', (world: TFlowWorld, table: DataTable) =>
  world.its(ToolCalls).finish(outcomeIn(table)),
);

Given('that tool call failed/fails with the result {string}', (world: TFlowWorld, result: string) =>
  world.its(ToolCalls).finish({ result, failed: true }),
);

Given('its agent made/makes the tool call {string}', (world: TFlowWorld, call: string) =>
  world.its(ToolCalls).make(call),
);

Given(
  'its agent made/makes the tool call {string}, which ended like this:',
  (world: TFlowWorld, call: string, table: DataTable) =>
    world.its(ToolCalls).make(call, outcomeIn(table)),
);

Given(
  'its agent made/makes the tool call {string}, which failed like this:',
  (world: TFlowWorld, call: string, table: DataTable) =>
    world.its(ToolCalls).make(call, { ...outcomeIn(table), failed: true }),
);

Given(
  'its agent made/makes the tool call {string}, with the result {string} and this diff:',
  (world: TFlowWorld, call: string, result: string, diff: DocString) =>
    world.its(ToolCalls).make(call, { result, diff: `${diff}` }),
);

/** One after the other, each from its start to its end. */
Given('its agent made/makes these tool calls:', async (world: TFlowWorld, table: DataTable) => {
  for (const [call = ''] of table.raw()) await world.its(ToolCalls).make(call);
});

/** By a subagent: the call that is named started it, and still runs. */
Given(
  'the call {string} was/is made inside of {string}',
  (world: TFlowWorld, call: string, outer: string) => world.its(ToolCalls).make(call, {}, outer),
);

Given(
  'the tool call {string} ended/ends with the result {string}',
  (world: TFlowWorld, call: string, result: string) =>
    world.its(ToolCalls).finish({ result }, call),
);

/** Of the work with that title, and not of the work spoken of last. */
Given(
  'the agent of {string} handed/hands over {string}',
  async (world: TFlowWorld, title: string, handoff: string) => {
    const { api, agents } = await world.tFlow();
    const id = world.work.called(title);
    await agents.of({ id }).handsOver({ title: handoff });
    expect((await api.work(id)).handoff?.title).toBe(handoff);
  },
);

/** As when Claude Code did not keep it. The agent goes on, in the same turn. */
Given(
  'its agent finds/found its session gone, and begins/began a new one',
  async (world: TFlowWorld) => {
    const { agents } = await world.tFlow();
    await agents.of(world.work).startsOver();
  },
);
