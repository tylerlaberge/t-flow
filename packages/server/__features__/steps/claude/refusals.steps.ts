import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import type { ReachedLimit } from '../../../src/agents/agent-runtime.js';
import { Claude } from './claude.js';
import { cannotAnswer, tellsOfLimit, turnEnds } from './messages.js';

// The turns that Claude Code ends with an error of its own. A limit of the plan that is reached is one, and no
// failure.

const REFUSED = "You've hit your 5-hour limit";

// An error of Claude Code's own

When(
  'its turn ends with the error {string}, for which Claude Code prints {string}',
  (world: TFlowWorld, error: string, printed: string) =>
    world
      .its(Claude)
      .tellsOf(
        cannotAnswer(error, printed),
        turnEnds(world.its(Claude).idsOfAll, { error: printed }),
      ),
);

Then(
  'T-Flow is told that the Claude agent failed with this, and nothing else of its turns:',
  (world: TFlowWorld, failure: DocString) => {
    expect(world.its(Claude).news).toEqual([`failed: ${failure}`]);
  },
);

Then('the session shows nothing that the agent said', (world: TFlowWorld) => {
  const said = world.its(Claude).heard.heard.filter((one) => one.startsWith('said: '));
  expect(said).toEqual([]);
});

// A limit of the plan

const inSeconds = (time: string) => new Date(time).getTime() / 1_000;

Given(
  'Claude Code said that the limit {string} is reached, and resets at {string}',
  (world: TFlowWorld, name: string, time: string) =>
    world.its(Claude).tellsOf(tellsOfLimit('rejected', name, inSeconds(time))),
);

Given(
  'Claude Code said that little is left of the limit {string}',
  (world: TFlowWorld, name: string) =>
    world
      .its(Claude)
      .tellsOf(tellsOfLimit('allowed_warning', name, inSeconds('2026-12-28T05:40:00.000Z'))),
);

Given('Claude refused the agent since a limit is reached', (world: TFlowWorld) =>
  world.its(Claude).tellsOf(cannotAnswer('rate_limit', REFUSED)),
);

When('its turn ends with that refusal', (world: TFlowWorld) =>
  world.its(Claude).tellsOf(turnEnds(world.its(Claude).idsOfAll, { error: REFUSED })),
);

const LIMITS = new Map<string, ReachedLimit['which']>([
  ['the 5-hour limit', '5-hour'],
  ['the weekly limit', 'weekly'],
  ['a limit that has no name', null],
]);

const isToldOf = (world: TFlowWorld, limit: string, resetsAt: string | null) => {
  const which = LIMITS.get(limit);
  if (which === undefined) throw new Error(`T-Flow does not speak of "${limit}".`);
  expect(world.its(Claude).heard.limits).toEqual([{ which, resetsAt }]);
  // Not a failure, and not a stop: this is all that it hears.
  expect(world.its(Claude).news).toHaveLength(1);
};

Then(
  'T-Flow is told of {}, which resets at {string}, and nothing else of its turns',
  (world: TFlowWorld, limit: string, time: string) => isToldOf(world, limit, time),
);

Then(
  'T-Flow is told of {}, which resets nobody knows when, and nothing else of its turns',
  (world: TFlowWorld, limit: string) => isToldOf(world, limit, null),
);
