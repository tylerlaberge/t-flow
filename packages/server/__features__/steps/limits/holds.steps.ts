import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { HoldWatch } from '../../../src/limits/hold-watch.js';
import { PlanHold } from '../../../src/limits/plan-hold.js';
import { HeldTime } from '../../fakes/held-time.js';

// How long a reached limit holds agents up, by itself: when it was reached, and what T-Flow makes of the
// time that Claude gave. All of it is on one day, and a time is written "10:15" or "10:14:59.999".

type Limit = PlanHold['which'];

const MINUTE = 60_000;
const timeOf = (written: string) => new Date(`2026-12-28T${written.padEnd(8, ':00')}Z`);

/** The limit that holds agents up in a scenario, with T-Flow watching for its end. */
class HeldUp {
  private held: PlanHold | null = null;
  private saidToBeOver = 0;
  private readonly time = new HeldTime();
  private readonly watch = new HoldWatch(this.time);

  constructor(world: TFlowWorld) {
    void world.closing.add(async () => {
      this.time.inside(() => this.watch.stop());
      this.time.release();
    });
  }

  get hold(): PlanHold {
    if (this.held === null) throw new Error('No step before this one has a limit reached.');
    return this.held;
  }

  /** An agent is refused, and was told this of the limit. It may not be the first. */
  refused(at: string, which: Limit, resetsAt: string | null): void {
    const now = timeOf(at);
    const limit = { which, resetsAt: resetsAt && timeOf(resetsAt).toISOString() };
    const next = PlanHold.from(limit, now);
    this.held = this.held?.followedBy(next, now) ?? next;
  }

  /** T-Flow begins to watch it, at this time. */
  watched(from: string): void {
    this.time.sleep(timeOf(from).getTime() - this.time.now().getTime());
    this.time.inside(() => this.watch.follow(this.hold, () => (this.saidToBeOver += 1)));
  }

  /** Has the time pass, a minute at a time at most, and does what is due by then. */
  async passUntil(at: string): Promise<void> {
    const left = () => timeOf(at).getTime() - this.time.now().getTime();
    while (left() > MINUTE) await this.time.pass(MINUTE);
    await this.time.pass(left());
  }

  sleepUntil(at: string): void {
    this.time.sleep(timeOf(at).getTime() - this.time.now().getTime());
  }

  /** Agents were set going again, so nothing holds them up any more. */
  end(): void {
    this.time.inside(() => this.watch.watch(null));
  }

  get timesOver(): number {
    return this.saidToBeOver;
  }
}

Given(
  /^at ([\d:.]+) an(other)? agent (?:is|was) refused, since the (5-hour|weekly) limit is reached, which resets at ([\d:.]+)$/,
  (world: TFlowWorld, at: string, _other: string, which: '5-hour' | 'weekly', resetsAt: string) =>
    world.its(HeldUp).refused(at, which, resetsAt),
);

Given(
  /^at ([\d:.]+) an(other)? agent (?:is|was) refused, and Claude says nothing of the limit$/,
  (world: TFlowWorld, at: string) => world.its(HeldUp).refused(at, null, null),
);

Given('T-Flow watches for its end from {word} on', (world: TFlowWorld, from: string) =>
  world.its(HeldUp).watched(from),
);

Given('the computer slept until {word}', (world: TFlowWorld, until: string) =>
  world.its(HeldUp).sleepUntil(until),
);

When('the time comes/came to {word}', (world: TFlowWorld, at: string) =>
  world.its(HeldUp).passUntil(at),
);

Given('T-Flow had the agents go on', (world: TFlowWorld) => world.its(HeldUp).end());

Then(
  'the {word} limit holds all agents up until {word}',
  (world: TFlowWorld, which: string, until: string) => {
    const { hold } = world.its(HeldUp);
    expect({ which: hold.which, until: hold.until }).toEqual({
      which,
      until: timeOf(until).toISOString(),
    });
  },
);

Then(
  'a limit that nobody can name holds all agents up until {word}',
  (world: TFlowWorld, until: string) => {
    const { hold } = world.its(HeldUp);
    expect({ which: hold.which, until: hold.until }).toEqual({
      which: null,
      until: timeOf(until).toISOString(),
    });
  },
);

Then('at {word} it still holds', (world: TFlowWorld, at: string) => {
  expect(world.its(HeldUp).hold.isOver(timeOf(at))).toBe(false);
});

Then('at {word} it holds no more', (world: TFlowWorld, at: string) => {
  expect(world.its(HeldUp).hold.isOver(timeOf(at))).toBe(true);
});

/** Each time, T-Flow has the agents go on. */
Then('T-Flow has found {int} time(s) that it is over', (world: TFlowWorld, times: number) => {
  expect(world.its(HeldUp).timesOver).toBe(times);
});
