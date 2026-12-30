import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { ToolCallFinished } from '../../../src/agents/agent-runtime.js';
import { handOverTurn, recorded } from '../../fakes/recorded-messages.js';
import { Claude } from './claude.js';
import { calls, thinks } from './messages.js';

// What Claude Code tells of an agent at work, and what the session shows of it. Where a real agent did it, or its
// messages were written after those of one, they are the recorded ones: a step makes sure that they say the same.

When(
  'Claude Code tells of a call of the tool {string} with:',
  (world: TFlowWorld, tool: string, input: DocString) =>
    world.its(Claude).tellsOf(calls('call-1', tool, JSON.parse(`${input}`))),
);

When(
  'Claude Code tells of the command {string}, which a real agent ran',
  async (world: TFlowWorld, command: string) => {
    const turn = handOverTurn();
    expect(JSON.stringify(turn[1])).toContain(JSON.stringify({ command }).slice(1, -1));
    // The turn begins, the agent runs the command, and Claude Code tells what came back of it.
    await world.its(Claude).tellsOf(...turn.slice(0, 3));
  },
);

When(
  'Claude Code tells of the command {string}, which failed',
  async (world: TFlowWorld, command: string) => {
    expect(JSON.stringify(recorded('failedCommand'))).toContain(command);
    await world.its(Claude).tellsOf(...recorded('failedCommand'));
  },
);

When(
  'Claude Code tells of an edit to the file {string}',
  async (world: TFlowWorld, path: string) => {
    expect(JSON.stringify(recorded('edit'))).toContain(path);
    await world.its(Claude).tellsOf(...recorded('edit'));
  },
);

When(
  'Claude Code tells of a subagent that reviews the diff, and reads the file {string}',
  async (world: TFlowWorld, path: string) => {
    expect(JSON.stringify(recorded('subagent'))).toContain(path);
    await world.its(Claude).tellsOf(...recorded('subagent'));
  },
);

When(
  'Claude Code tells/told that the agent added the task {string}',
  async (world: TFlowWorld, task: string) => {
    const [asked, answered] = recorded('todos');
    if (!asked || !answered) throw new Error('No task was recorded.');
    expect(JSON.stringify(asked)).toContain(task);
    await world.its(Claude).tellsOf(asked, answered);
  },
);

When('Claude Code tells that the agent began on that task', (world: TFlowWorld) =>
  world.its(Claude).tellsOf(...recorded('todos').slice(2)),
);

When(
  'Claude Code tells {int} seconds later that the agent thought {string}',
  async (world: TFlowWorld, seconds: number, thought: string) => {
    await world.its(Claude).time.pass(seconds * 1_000);
    await world.its(Claude).tellsOf(thinks(thought));
  },
);

// What the session shows

/** `cut off`: T-Flow was told that nothing can come of it any more. No call may be told both of. */
function howItEnded(end: ToolCallFinished | undefined, isCutOff: boolean): string {
  const ended = end === undefined ? [] : [end.result ?? 'no result'];
  return [...ended, ...(isCutOff ? ['cut off'] : [])].join(', and ') || 'nothing yet';
}

/** Every call that the agent made, the oldest first, by the columns that the table has. */
Then('the session shows these calls:', (world: TFlowWorld, table: DataTable) => {
  const { started, finished, cutOff } = world.its(Claude).heard;
  const shown = started.map(({ call, tool, title, parent }) => {
    const end = finished.find((one) => one.call === call);
    const outer = started.find((one) => one.call === parent);
    return new Map([
      ['tool', tool],
      ['line', title],
      ['under', parent === null ? '' : (outer?.title ?? `${parent}, which is not shown`)],
      ['ended with', howItEnded(end, cutOff.includes(call))],
      ['failed', end?.failed ? 'yes' : 'no'],
    ]);
  });
  const [columns = []] = table.raw();
  expect(shown.map((call) => columns.map((column) => call.get(column)))).toEqual(table.rows());
});

Then('the session shows no call', (world: TFlowWorld) => {
  expect(world.its(Claude).heard.started).toEqual([]);
});

Then('the call has this for its output:', (world: TFlowWorld, output: DocString) => {
  expect(world.its(Claude).heard.finished.map((call) => call.output)).toEqual([`${output}`]);
});

Then('the call has this for its change:', (world: TFlowWorld, diff: DocString) => {
  expect(world.its(Claude).heard.finished.map((call) => call.diff)).toEqual([`${diff}`]);
});

Then('the todo list of the session is:', (world: TFlowWorld, table: DataTable) => {
  const list = world.its(Claude).heard.todoLists.at(-1) ?? [];
  expect(list.map(({ text, state }) => ({ task: text, state }))).toEqual(table.hashes());
});

Then(
  'the session shows that the agent thought for {int} seconds: {string}',
  (world: TFlowWorld, seconds: number, text: string) => {
    expect(world.its(Claude).heard.thoughts).toEqual([{ seconds, text }]);
  },
);
