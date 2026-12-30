import { Given } from 'quickpickle';
import { expect } from 'vitest';
import type { TFlowWorld } from '../t-flow-world.js';
import { ToolCalls } from '../tool-calls.js';

// The subagents of an agent. One that goes on in the background is at work while its agent does something
// else, or nothing. "That subagent" is the one that was started last. A tool call is written as T-Flow shows
// it: "Agent code-reviewer · Review the diff" is the one that starts a subagent.

/** The call that starts it has ended by then: the agent does not wait for it. */
Given(
  'its agent started/starts the subagent {string}, which goes on in the background',
  (world: TFlowWorld, call: string) => world.its(ToolCalls).startBehind(call),
);

/** It has started, and does not end by itself. */
Given('that subagent started/starts the tool call {string}', (world: TFlowWorld, call: string) =>
  world.its(ToolCalls).startBySubagent(call),
);

/** By a subagent that its agent waits for: the call that is named started it, and still runs. */
Given(
  'the call {string} was/is started inside of {string}',
  (world: TFlowWorld, call: string, outer: string) => world.its(ToolCalls).start(call, outer),
);

/** It is still at work then, as with any command of its own that it left running. */
Given('its agent ended/ends its turn, and waits for that subagent', async (world: TFlowWorld) => {
  const { agents } = await world.tFlow();
  await agents.of(world.work).waits();
  expect(await world.workNow()).toMatchObject({ state: 'working' });
});

/** Whatever made it is gone. */
Given(
  'Claude Code says that nothing will come of the tool call {string} any more',
  (world: TFlowWorld, call: string) => world.its(ToolCalls).cutOff(call),
);
