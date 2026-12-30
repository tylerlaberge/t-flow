import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Passes } from '../../../src/access/passes.js';
import { Clock } from '../../../src/system/clock.js';

// Passes by themselves, at a time that the scenario sets.

/** A clock that stands until a step moves it on. */
class SetClock extends Clock {
  private time = Date.UTC(2026, 11, 27, 9, 0, 0);

  now(): Date {
    return new Date(this.time);
  }

  goesOn(seconds: number): void {
    this.time += seconds * 1000;
  }
}

class Issued {
  readonly clock = new SetClock();
  readonly passes = new Passes(this.clock);
  first = '';
  next = '';
  isTaken: boolean | null = null;
}

const NEARLY: Record<string, (pass: string) => string> = {
  'nothing at all': () => '',
  'the pass and one more letter': (pass) => `${pass}A`,
  'the pass without its first letter': (pass) => pass.slice(1),
  'as many letters as a pass has, all A': (pass) => 'A'.repeat(pass.length),
};

Given('a pass', (world: TFlowWorld) => {
  const issued = world.its(Issued);
  issued.first = issued.passes.issue();
});

Given('a pass, and one that was made after it', (world: TFlowWorld) => {
  const issued = world.its(Issued);
  issued.first = issued.passes.issue();
  issued.next = issued.passes.issue();
});

When('it is shown after {int} second(s)', (world: TFlowWorld, seconds: number) => {
  const issued = world.its(Issued);
  issued.clock.goesOn(seconds);
  issued.isTaken = issued.passes.take(issued.first);
});

Then('the pass is taken', (world: TFlowWorld) => {
  expect(world.its(Issued).isTaken).toBe(true);
});

Then('the pass is not taken', (world: TFlowWorld) => {
  expect(world.its(Issued).isTaken).toBe(false);
});

Then('the pass is not taken a second time', (world: TFlowWorld) => {
  const { passes, first } = world.its(Issued);
  expect(passes.take(first)).toBe(false);
});

Then('the two are not the same', (world: TFlowWorld) => {
  const { first, next } = world.its(Issued);
  expect(next).not.toBe(first);
});

Then('none of these is taken for the first:', (world: TFlowWorld, table: DataTable) => {
  const { passes, first } = world.its(Issued);
  for (const [what = ''] of table.raw()) {
    const nearly = NEARLY[what];
    if (!nearly) throw new Error(`No step knows what "${what}" is.`);
    expect([what, passes.take(nearly(first))]).toEqual([what, false]);
  }
});

Then('the first is still good', (world: TFlowWorld) => {
  const { passes, first } = world.its(Issued);
  expect(passes.take(first)).toBe(true);
});
