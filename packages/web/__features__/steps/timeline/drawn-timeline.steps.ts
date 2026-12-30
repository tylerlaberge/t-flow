import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import type { TimelineNode } from '../../../src/stores/timeline/timeline';
import { DrawnTimeline } from './drawn-timeline';

// The timeline by itself, with no server and no page: what is drawn of the work that a scenario tells of.

Given(
  'drawn at noon: work that is {word} at the step {string}',
  (world: TFlowWorld, state: string, step: string) => {
    world.its(DrawnTimeline).standsAt(step, state);
  },
);

Given(
  'drawn at noon: work that is {word} at the step {string} of the flow {string}',
  (world: TFlowWorld, state: string, step: string, flow: string) => {
    world.its(DrawnTimeline).standsAt(step, state, flow);
  },
);

Given(
  'drawn at noon: work that is done, on the flow {string}',
  (world: TFlowWorld, flow: string) => {
    world.its(DrawnTimeline).isDone(flow);
  },
);

/** It is in the cycle after that one. */
Given(
  'it was sent back from {string} to {string}, in cycle {int}',
  (world: TFlowWorld, from: string, to: string, cycle: number) => {
    world.its(DrawnTimeline).wasSentBack(from, to, cycle);
  },
);

Given('drawn by itself: the flow {string}', (world: TFlowWorld, flow: string) => {
  world.its(DrawnTimeline).isOfTheFlow(flow);
});

Then('the timeline is called {string}', (world: TFlowWorld, name: string) => {
  expect(world.its(DrawnTimeline).timeline.name).toBe(name);
});

/** Every step of the flow, in its order. */
Then('its steps are called:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(DrawnTimeline).nodes.map((node) => node.name)).toEqual(table.raw().flat());
});

const SHAPES = { agent: 'circle', human: 'diamond' } as const;

/** What each state is drawn as: the class of the design's CSS that does it. */
const LOOKS: Record<string, string> = {
  'is-done': 'done',
  'is-working': 'working',
  'is-waiting': 'waiting',
  '': 'not started',
};

function drawn({ stepName, doer, stateClass }: TimelineNode) {
  return { step: stepName, shape: SHAPES[doer], 'drawn as': LOOKS[stateClass] ?? stateClass };
}

Then('its steps are drawn like this:', (world: TFlowWorld, table: DataTable) => {
  expect(world.its(DrawnTimeline).nodes.map(drawn)).toEqual(table.hashes());
});

/** Of all its stages, in the order of the flow. */
Then('its stages are drawn like this:', (world: TFlowWorld, table: DataTable) => {
  const { stages } = world.its(DrawnTimeline).timeline;
  expect(
    stages.map(({ name, nodes, isDone, isCurrent }) => ({
      stage: name,
      steps: `${nodes.length}`,
      'drawn as': isDone ? 'done' : isCurrent ? 'the current one' : 'still to do',
    })),
  ).toEqual(table.hashes());
});

Then('it has the mark {string}', (world: TFlowWorld, words: string) => {
  expect(world.its(DrawnTimeline).timeline.sentBack).toBe(words);
});

Then('it has no mark of having been sent back', (world: TFlowWorld) => {
  expect(world.its(DrawnTimeline).timeline.sentBack).toBeNull();
});

/** The line that leads back is drawn from the last of them to the first, and under each between. */
Then(
  'the way back is drawn under these steps, from the last to the first:',
  (world: TFlowWorld, table: DataTable) => {
    const { nodes } = world.its(DrawnTimeline);
    const under = nodes.filter((node) => node.inReturn);
    expect(under.map((node) => node.stepName)).toEqual(table.raw().flat());
    expect(nodes.filter((node) => node.startsReturn)).toEqual(under.slice(0, 1));
    expect(nodes.filter((node) => node.endsReturn)).toEqual(under.slice(-1));
  },
);
