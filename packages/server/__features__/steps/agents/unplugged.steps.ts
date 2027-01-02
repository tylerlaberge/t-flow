import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { KeyEraser } from '../../../src/access/key-eraser.js';
import { AgentReports, type ReportParts } from '../../../src/agents/agent-reports.js';
import type { Instruction } from '../../../src/agents/agent-runtime.js';
import type { Work } from '../../../src/work/work.js';
import { WorkByItself } from '../work/work-by-itself.js';

// An agent that stops with an error, in a repository that is there or not. "It" is the work by itself.

class Stop {
  isPluggedIn = true;
  timesLooked = 0;
  untold: Instruction | undefined;

  constructor(private readonly world: TFlowWorld) {}

  async with(error: string): Promise<void> {
    const { work } = this.world.its(WorkByItself);
    await new AgentReports(work.id, this.partsFor(work)).failed(error, this.untold);
  }

  /** What takes part in the failure of an agent. Nothing else of T-Flow is there. */
  private partsFor(work: Work): ReportParts {
    return Object.assign(Object.create(null), {
      moves: { make: async (decide: (move: object) => unknown) => decide({ work: () => work }) },
      works: { find: () => work.record },
      keys: KeyEraser.ofNone,
      repositories: {
        isReady: async () => {
          this.timesLooked += 1;
          return this.isPluggedIn;
        },
      },
    });
  }
}

Given('its agent was to be told {string}', (world: TFlowWorld, text: string) => {
  world.its(Stop).untold = { text, holdsOutsideText: false };
});

When(
  'its agent stops with the error {string}, and its repository is there',
  (world: TFlowWorld, error: string) => world.its(Stop).with(error),
);

When(
  'its agent stops/stopped with the error {string}, and its disk turns/turned out to be unplugged',
  (world: TFlowWorld, error: string) => {
    world.its(Stop).isPluggedIn = false;
    return world.its(Stop).with(error);
  },
);

Then('its state is {string}, and it says of no failure', (world: TFlowWorld, state: string) => {
  expect(world.its(WorkByItself).work.record).toMatchObject({ state, failure: null });
});

Then('T-Flow looked once whether the repository is there', (world: TFlowWorld) => {
  expect(world.its(Stop).timesLooked).toBe(1);
});
