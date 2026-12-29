import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { LimitReading } from '../../../src/stores/project/limit-reading';
import type { UsageLevel } from '../../../src/stores/project/usage-level';
import { NOON } from '../../fakes/works';

// How a limit of the plan reads by itself, at noon.

const HOUR = 3_600_000;

/** The limit of a scenario, as the status bar has it. */
class Limit {
  private read: UsageLevel | null = null;

  is(percent: number, resetsIn: number | null): void {
    const resetsAt = resetsIn === null ? null : new Date(NOON + resetsIn).toISOString();
    const names = { name: 'Weekly limit', label: 'week' };
    this.read = new LimitReading(names, { percent, resetsAt }, NOON).level;
  }

  get level(): UsageLevel {
    if (this.read === null) throw new Error('No step before this one has a limit.');
    return this.read;
  }
}

Given(
  'a limit of which {float}% is used, and which resets in {float} hour(s)',
  (world: TFlowWorld, percent: number, hours: number) => {
    world.its(Limit).is(percent, hours * HOUR);
  },
);

Given(
  'a limit of which {float}% is used, and which was to reset {float} hour(s) ago',
  (world: TFlowWorld, percent: number, hours: number) => {
    world.its(Limit).is(percent, -hours * HOUR);
  },
);

Given(
  'a limit of which {float}% is used, and nobody knows when it resets',
  (world: TFlowWorld, percent: number) => {
    world.its(Limit).is(percent, null);
  },
);

/** After its reading. */
Then('of its reset it says {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(Limit).level.small).toBe(words);
});

Then('it says nothing of its reset', (world: TFlowWorld) => {
  expect(world.its(Limit).level.small).toBeNull();
});

Then('it reads {string}', (world: TFlowWorld, reading: string) => {
  expect(world.its(Limit).level.reading).toBe(reading);
});

Then('it is read out as {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(Limit).level.inWords).toBe(words);
});

/** Two of them have a color of their own, since they want the human's eye. */
const DRAWN: Record<string, UsageLevel['tone']> = {
  'one that is reached': 'out',
  'one that runs low': 'low',
  'any other': 'plain',
};

Then(
  /^it is drawn as (one that is reached|one that runs low|any other)$/,
  (world: TFlowWorld, how: string) => {
    expect(world.its(Limit).level.tone).toBe(DRAWN[how]);
  },
);
