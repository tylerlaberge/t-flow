import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { Claude } from './claude.js';
import { runsBehind, turnBegins, turnEnds } from './messages.js';

// The turns of a Claude agent as Claude Code tells of them, and what T-Flow is told of them. "It" is the agent.

const MODEL = 'claude-opus-5-6';

const begins = (world: TFlowWorld, model = MODEL) => world.its(Claude).tellsOf(turnBegins(model));

const ends = (world: TFlowWorld, read: (claude: Claude) => string[]) => {
  const claude = world.its(Claude);
  return claude.tellsOf(turnEnds(read(claude)));
};

Given('its turn began', (world: TFlowWorld) => begins(world));

When(
  'Claude Code begins/began a turn with the model {string}',
  (world: TFlowWorld, model: string) => begins(world, model),
);

When('its turn ends/ended having read all that it was told', (world: TFlowWorld) =>
  ends(world, (claude) => claude.idsOfAll),
);

When('its turn ends/ended having read only {string}', (world: TFlowWorld, text: string) =>
  ends(world, (claude) => claude.idsOf(text)),
);

/** One that began by itself has read nothing. */
When('its turn ends', (world: TFlowWorld) => ends(world, () => []));

When('Claude Code wakes/woke it', (world: TFlowWorld) => begins(world));

// What it left running. Claude Code tells of all that runs in the background whenever that changes.

const leaves = (world: TFlowWorld, ...tasks: { command: string; ambient?: boolean }[]) =>
  world.its(Claude).tellsOf(runsBehind(tasks));

Given('it left {string} running in the background', (world: TFlowWorld, command: string) =>
  leaves(world, { command }),
);

Given(
  'it left {string} running in the background, where Claude Code runs {string} for itself',
  (world: TFlowWorld, command: string, own: string) =>
    leaves(world, { command }, { command: own, ambient: true }),
);

Given('it waits for {string}', async (world: TFlowWorld, command: string) => {
  await leaves(world, { command });
  await ends(world, (claude) => claude.idsOfAll);
});

When('{string} ended', (world: TFlowWorld, _command: string) => leaves(world));

When('{string} ended, and {string} still runs', (world: TFlowWorld, _ended: string, own: string) =>
  leaves(world, { command: own, ambient: true }),
);

When('{int} minutes pass with no word of the Claude agent', (world: TFlowWorld, minutes: number) =>
  world.its(Claude).time.pass(minutes * 60_000),
);

When('{int} seconds pass with no word of the Claude agent', (world: TFlowWorld, seconds: number) =>
  world.its(Claude).time.pass(seconds * 1_000),
);

// What T-Flow is told

const IN_WORDS = new Map([
  ['stopped', 'it stopped'],
  ['went on', 'it went on by itself'],
]);

/** All that it is told of how a turn began or ended since the scenario began, failures and limits included. */
Then(
  'T-Flow is told this of its turns, and nothing else:',
  (world: TFlowWorld, table: DataTable) => {
    expect(world.its(Claude).news.map((news) => IN_WORDS.get(news) ?? news)).toEqual(
      table.raw().flat(),
    );
  },
);

Then('T-Flow is told nothing of its turns', (world: TFlowWorld) => {
  expect(world.its(Claude).news).toEqual([]);
});

Then(
  'T-Flow was told {int} times that the Claude agent stopped',
  (world: TFlowWorld, times: number) => {
    expect(world.its(Claude).news).toEqual(Array.from({ length: times }, () => 'stopped'));
  },
);

Then('Claude Code was asked {int} time(s) to end a turn', (world: TFlowWorld, times: number) => {
  const { processes } = world.its(Claude).code;
  expect(processes.map(({ interruptions }) => interruptions)).toEqual([times]);
});
