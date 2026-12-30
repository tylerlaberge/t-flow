import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { AppStores } from '../../../src/app/app-stores';
import { FakeServices } from '../../fakes/services';
import { World } from '../../fakes/world';

// What a component may do with a store, asked of the stores in no browser.

class Stores {
  readonly all = new AppStores(new FakeServices(new World().answers));

  /** The actions that a scenario may take from their store, each without it. */
  readonly actions = new Map([
    ['board.toggleDone', this.all.board.toggleDone],
    ['attention.toggleList', this.all.attention.toggleList],
  ]);
}

Given('the stores of an app that has work to show', async (world: TFlowWorld) => {
  const { all } = world.its(Stores);
  all.mount();
  await expect.poll(() => all.works.loaded).toBe(true);
  expect(all.board.doneIsOpen).toBe(false);
  expect(all.attention.listIsOpen).toBe(false);
});

When(
  '{string} is taken from its store, and called by itself',
  (world: TFlowWorld, name: string) => {
    const action = world.its(Stores).actions.get(name);
    if (!action) throw new Error(`No scenario may take the action "${name}".`);
    action();
  },
);

Then('in that store the section "Done today" is unfolded', (world: TFlowWorld) => {
  expect(world.its(Stores).all.board.doneIsOpen).toBe(true);
});

Then('in that store the list of what waits is unfolded', (world: TFlowWorld) => {
  expect(world.its(Stores).all.attention.listIsOpen).toBe(true);
});
