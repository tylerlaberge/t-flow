import type { PlanUsage } from '@t-flow/testing/api/types';
import { planUsageIn } from '@t-flow/testing/features/plan-usage';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { z } from 'zod';
import { Listening } from '../sessions/listening.js';

// What the server tells the app of the limits of the plan, and of the context of each agent.

/** Both limits. One that the table does not have is not known. */
Then('the board has this of the plan:', async (world: TFlowWorld, table: DataTable) => {
  const { api } = await world.tFlow();
  expect((await api.project()).planUsage).toEqual(planUsageIn(table));
});

Then('the board has nothing of the plan', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  expect((await api.project()).planUsage).toBeNull();
});

const OfTheBoard = z.looseObject({ planUsage: z.unknown() });

Then('the app is told this of the plan:', async (world: TFlowWorld, table: DataTable) => {
  const told = (): unknown[] =>
    world
      .its(Listening)
      .all('project')
      .map((data) => OfTheBoard.parse(data).planUsage);
  const usage: PlanUsage = planUsageIn(table);
  await expect.poll(told).toContainEqual(usage);
});

Given(
  'the agent of {string} said/says that its context holds {int} of {int} tokens',
  async (world: TFlowWorld, title: string, tokens: number, window: number) => {
    const { agents } = await world.tFlow();
    await agents.of({ id: world.work.called(title) }).fillsContext({ tokens, window });
  },
);

Then(
  'the work says that the context of its agent holds {int} of {int} tokens',
  async (world: TFlowWorld, tokens: number, window: number) => {
    expect((await world.workNow()).context).toEqual({ tokens, window });
  },
);

Then(
  'the work {string} says that the context of its agent holds {int} of {int} tokens',
  async (world: TFlowWorld, title: string, tokens: number, window: number) => {
    const { api } = await world.tFlow();
    expect((await api.work(world.work.called(title))).context).toEqual({ tokens, window });
  },
);

Then(
  'the work {string} says nothing of the context of its agent',
  async (world: TFlowWorld, title: string) => {
    const { api } = await world.tFlow();
    expect((await api.work(world.work.called(title))).context).toBeNull();
  },
);
