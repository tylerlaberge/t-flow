import type { Entry, Handoff, History, Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Given, Then } from 'quickpickle';
import { expect } from 'vitest';

// What the human had seen of a piece of work before T-Flow went, and finds again once it is back.

class AsItWas {
  session: Entry[] = [];
  history: History | null = null;
  handoffs: Handoff[] = [];
  place: Pick<Work, 'worktree' | 'branch'> | null = null;
}

Given('the human has read the session of the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { entries } = await api.session(world.work.id);
  expect(entries).not.toEqual([]);
  world.its(AsItWas).session = entries;
});

/** What came after is in the session too. */
Then('the session still begins with all that they had read', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const { session } = world.its(AsItWas);
  expect(session).not.toEqual([]);
  expect((await api.session(world.work.id)).entries.slice(0, session.length)).toEqual(session);
});

Given('the human has read the history and the handoffs of the work', async (world: TFlowWorld) => {
  const { api } = await world.tFlow();
  const seen = world.its(AsItWas);
  seen.history = await api.history(world.work.id);
  seen.handoffs = await api.handoffs(world.work.id);
  expect(seen.handoffs).not.toEqual([]);
});

Then(
  'its history and its handoffs are all just as they had read them',
  async (world: TFlowWorld) => {
    const { api } = await world.tFlow();
    const { history, handoffs } = world.its(AsItWas);
    expect(await api.history(world.work.id)).toEqual(history);
    expect(await api.handoffs(world.work.id)).toEqual(handoffs);
  },
);

Given('the human has seen where its worktree is, and its branch', async (world: TFlowWorld) => {
  const { worktree, branch } = await world.workNow();
  expect(worktree).not.toBeNull();
  world.its(AsItWas).place = { worktree, branch };
});

Then(
  'the work still has that worktree and that branch, and git knows of no other worktree',
  async (world: TFlowWorld) => {
    const { project } = await world.tFlow();
    const { place } = world.its(AsItWas);
    expect(await world.workNow()).toMatchObject({ ...place });
    expect(await project.worktrees()).toEqual([place?.worktree]);
  },
);

Then('its summary is still:', async (world: TFlowWorld, summary: DocString) => {
  expect((await world.workNow()).handoff?.summary).toBe(`${summary}`);
});
