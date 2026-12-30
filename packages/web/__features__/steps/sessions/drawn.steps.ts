import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { type DrawnRow, DrawnSession } from './drawn-session';

// How the app orders and folds the lines of a session before it draws them, worked out in no browser.

/** The rows that the app drew last. */
class Drawn {
  rows: DrawnRow[] = [];
}

function write(session: DrawnSession, { line = '', words = '', inside = '' }): void {
  switch (line) {
    case 'the agent said':
      session.says(words);
      break;
    case 'the agent was told':
      session.isTold(words);
      break;
    case 'the step began':
      session.beginsItsStep();
      break;
    case 'a tool call':
      session.calls(words, 'done', inside || undefined);
      break;
    case 'a tool call that runs':
      session.calls(words, 'running', inside || undefined);
      break;
    default:
      throw new Error(`No session has a line "${line}".`);
  }
}

/** In the order in which they were written. `inside`: the tool call of a subagent that made this one. */
Given('a session with these lines:', (world: TFlowWorld, table: DataTable) => {
  for (const row of table.hashes()) write(world.its(DrawnSession), row);
});

Given(
  'the tool call {string} of that session ended with {string}',
  (world: TFlowWorld, call: string, result: string) => {
    world.its(DrawnSession).ends(call, result);
  },
);

When('the app draws that session', (world: TFlowWorld) => {
  world.its(Drawn).rows = world.its(DrawnSession).draw();
});

Then('from the top the human sees:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(Drawn).rows).toEqual(table.hashes());
});
