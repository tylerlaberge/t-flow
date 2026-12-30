import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AgentsShell } from './agents-shell.js';

// What an agent's shell makes of commands, by itself: no T-Flow runs that could give one its turn.

Given('T-Flow itself was started by a heavy command', (world: TFlowWorld) => {
  world.its(AgentsShell).isStartedInsideATurn();
});

When('an agent runs:', async (world: TFlowWorld, command: DocString) => {
  await world.its(AgentsShell).runs(`${command}`);
});

When('a heavy command whose turn has come runs:', async (world: TFlowWorld, command: DocString) => {
  await world.its(AgentsShell).runsInsideATurn(`${command}`);
});

/** All of it, but for a line break at its end. */
Then('it prints:', (world: TFlowWorld, printed: DocString) => {
  expect(world.its(AgentsShell).output.replace(/\n$/, '')).toBe(`${printed}`);
});
