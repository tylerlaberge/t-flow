import type { AskedCall } from '@t-flow/contract';
import { askedCallIn } from '@t-flow/testing/features/asked-calls';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { askedTexts, whyAsked } from '../../../src/stores/session/asked-call';

// What the app tells of a call that an agent asks to be allowed, worked out in no browser.

/** The call that an agent asks for. */
class CallAskedFor {
  private call: AskedCall | null = null;

  is(call: AskedCall): void {
    this.call = call;
  }

  get told(): AskedCall {
    if (!this.call) throw new Error('No step before this one has an agent ask for a call.');
    return this.call;
  }
}

/** A row for each thing that there is to tell beyond the one line of the call. */
When('an agent asks to be allowed a call that:', (world: TFlowWorld, table: DataTable) => {
  world.its(CallAskedFor).is(askedCallIn(table));
});

When(
  'an agent asks to be allowed a call that puts in {int} times {string}, and {int} characters more',
  (world: TFlowWorld, times: number, text: string, more: number) => {
    const adds = { text: text.repeat(times), more };
    const nothing = { removes: null, rest: null, reason: null, blockedPath: null };
    world.its(CallAskedFor).is({ ...nothing, adds });
  },
);

When('an agent asks to be allowed a call that its one line tells whole', (world: TFlowWorld) => {
  const call = { removes: null, adds: null, rest: null, reason: null, blockedPath: null };
  world.its(CallAskedFor).is(call);
});

/** What a text is drawn as, in the words of a scenario. */
const DRAWN_AS = { added: 'put in', removed: 'taken out', plain: 'neither' } as const;

/** Every text under the call, in its order. Of all of these nothing is left out. */
Then('the human reads under the call:', (world: TFlowWorld, table: DataTable) => {
  const texts = askedTexts(world.its(CallAskedFor).told);
  expect(
    texts.map((one) => ({ heading: one.label, text: one.text, 'drawn as': DRAWN_AS[one.tone] })),
  ).toEqual(table.hashes());
  expect(texts.map((one) => one.note)).toEqual(texts.map(() => null));
});

Then(
  'the human reads under the call {string}, with the note {string}',
  (world: TFlowWorld, heading: string, note: string) => {
    const texts = askedTexts(world.its(CallAskedFor).told);
    expect(texts.map((one) => [one.label, one.note])).toEqual([[heading, note]]);
  },
);

Then('there is nothing more to read under the call', (world: TFlowWorld) => {
  expect(askedTexts(world.its(CallAskedFor).told)).toEqual([]);
});

Then('the human is told why Claude Code asks:', (world: TFlowWorld, table: DataTable) => {
  const told = whyAsked(world.its(CallAskedFor).told);
  expect(told.map(({ label, text }) => [label, text])).toEqual(table.raw());
});

Then('the human is not told why Claude Code asks', (world: TFlowWorld) => {
  expect(whyAsked(world.its(CallAskedFor).told)).toEqual([]);
});
