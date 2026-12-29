import { type DataTable, type DocString, Given } from 'quickpickle';
import { expect } from 'vitest';
import type { AskedCall } from '../../api/types.js';
import { askedCallIn } from '../asked-calls.js';
import { asWritten } from '../characters.js';
import type { TFlowWorld } from '../t-flow-world.js';
import { toolCallIn } from '../tool-calls.js';

// An agent asks to be allowed a tool call. Where a step names no answers, the human is offered "Allow
// once" and "Deny". A character that nobody could see is written by its number: {U+202E}.

const ONCE_OR_NOT = ['Allow once', 'Deny'];

async function asks(
  world: TFlowWorld,
  written: string,
  answers = ONCE_OR_NOT,
  whole?: AskedCall,
): Promise<void> {
  const { agents } = await world.tFlow();
  const call = toolCallIn(asWritten(written));
  await agents.of(world.work).asksPermission(call, answers, whole);
  expect(await world.workNow()).toMatchObject({
    state: 'asking',
    question: { kind: 'permission', question: asWritten(written) },
  });
}

Given('its agent asked/asks to be allowed {string}', (world: TFlowWorld, call: string) =>
  asks(world, call),
);

Given('its agent asked/asks to be allowed this:', (world: TFlowWorld, call: DocString) =>
  asks(world, `${call}`),
);

Given(
  'its agent asked/asks to be allowed {string}, with these answers:',
  (world: TFlowWorld, call: string, table: DataTable) => asks(world, call, table.raw().flat()),
);

Given(
  'its agent asked/asks to be allowed {string}, a call that says more:',
  (world: TFlowWorld, call: string, table: DataTable) =>
    asks(world, call, ONCE_OR_NOT, askedCallIn(table)),
);
