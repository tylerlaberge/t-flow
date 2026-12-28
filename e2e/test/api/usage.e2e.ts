import type { PlanUsage, Project, ServerEvent } from '../../testers/api/types.js';
import { expect, test } from '../../testers/fixtures.js';

// A Claude plan has two limits that every agent counts against: one over five hours and one over
// the week. The project says how much of each is used. What fills up in one agent alone is its
// context, and its work says how full that is.

const PLAN: PlanUsage = {
  fiveHour: { percent: 28, resetsAt: '2026-12-28T05:40:00.000Z' },
  week: { percent: 40, resetsAt: '2026-12-29T18:00:00.000Z' },
};

const projectEvent = (event: ServerEvent) => event.type === 'project';

test.describe('the limits of the Claude plan', () => {
  test('are part of the project: how much of each is used, and when it resets', async ({
    api,
    agents,
  }) => {
    await agents.planUses(PLAN);

    expect((await api.project()).planUsage).toEqual(PLAN);
  });

  test('are announced when they move', async ({ api, agents }) => {
    const events = await api.events();

    await agents.planUses(PLAN);

    const announced = await events.next(projectEvent);
    expect((announced.data as Project).planUsage).toEqual(PLAN);
    events.close();
  });

  test('are not there without a plan, as with an API key', async ({ api }) => {
    expect((await api.project()).planUsage).toBeNull();
  });

  test('can be known one without the other', async ({ api, agents }) => {
    await agents.planUses({ ...PLAN, fiveHour: null });

    expect((await api.project()).planUsage).toEqual({ fiveHour: null, week: PLAN.week });
  });
});

test.describe('the context of an agent', () => {
  test('is what the agent last said: the tokens in it, and how many fit', async ({
    api,
    works,
    agents,
  }) => {
    const work = await works.add();

    await agents.of(work).fillsContext({ tokens: 230_000, window: 1_000_000 });
    await agents.of(work).fillsContext({ tokens: 60_000, window: 1_000_000 });

    expect((await api.work(work.id)).context).toEqual({ tokens: 60_000, window: 1_000_000 });
  });

  test('is each agent’s own', async ({ api, works, agents }) => {
    const first = await works.add('Rate-limit the events API per API key');
    const second = await works.add('CSV export for the delivery log');

    await agents.of(first).fillsContext({ tokens: 230_000, window: 1_000_000 });

    expect((await api.work(first.id)).context).toEqual({ tokens: 230_000, window: 1_000_000 });
    expect((await api.work(second.id)).context).toBeNull();
  });

  test('is still known at a gate, and after a restart', async ({ api, works, agents, server }) => {
    const work = await works.add();
    await agents.of(work).fillsContext({ tokens: 230_000, window: 1_000_000 });
    await agents.of(work).handsOver({ title: 'Plan written' });

    await server.stop();
    await server.start();

    expect(await api.work(work.id)).toMatchObject({
      state: 'waiting',
      context: { tokens: 230_000, window: 1_000_000 },
    });
  });
});
