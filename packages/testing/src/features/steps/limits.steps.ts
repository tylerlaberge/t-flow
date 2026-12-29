import { Given } from 'quickpickle';
import { ReachedLimits, THREE_HOURS } from '../reached-limits.js';
import type { TFlowWorld } from '../t-flow-world.js';

// An agent reaches a limit of the Claude plan: Claude refuses it, and any other, until the limit resets.

const by = (world: TFlowWorld, ...titles: string[]) =>
  titles.map((title) => world.work.called(title));

Given('that agent reached/reaches the 5-hour limit, which resets in 3 hours', (world: TFlowWorld) =>
  world.its(ReachedLimits).reachedBy([world.work.id], '5-hour', THREE_HOURS),
);

Given(
  'that agent reached/reaches the 5-hour limit, which resets in {int} seconds',
  (world: TFlowWorld, seconds: number) =>
    world.its(ReachedLimits).reachedBy([world.work.id], '5-hour', seconds),
);

Given('that agent reached/reaches the weekly limit, which resets in 3 hours', (world: TFlowWorld) =>
  world.its(ReachedLimits).reachedBy([world.work.id], 'weekly', THREE_HOURS),
);

Given(
  'that agent reached/reaches a limit, and Claude does not say which one or when it resets',
  (world: TFlowWorld) => world.its(ReachedLimits).unknownReachedBy(world.work.id),
);

Given(
  'the agent of {string} reached/reaches the 5-hour limit, which resets in 3 hours',
  (world: TFlowWorld, title: string) =>
    world.its(ReachedLimits).reachedBy(by(world, title), '5-hour', THREE_HOURS),
);

Given(
  'the agent of {string} reached/reaches the 5-hour limit, which resets in {int} seconds',
  (world: TFlowWorld, title: string, seconds: number) =>
    world.its(ReachedLimits).reachedBy(by(world, title), '5-hour', seconds),
);

Given(
  'the agents of {string} and {string} reached/reach the 5-hour limit, which resets in 3 hours',
  (world: TFlowWorld, first: string, second: string) =>
    world.its(ReachedLimits).reachedBy(by(world, first, second), '5-hour', THREE_HOURS),
);

Given(
  'the agents of {string} and {string} reached/reach the 5-hour limit, which resets in {int} seconds',
  (world: TFlowWorld, first: string, second: string, seconds: number) =>
    world.its(ReachedLimits).reachedBy(by(world, first, second), '5-hour', seconds),
);
