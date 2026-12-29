import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { TypedLink } from './typed-link';

// The box for the link by itself, with a server that answers when the scenario says so.

When('the human types/typed {string} for the link', (world: TFlowWorld, text: string) => {
  world.its(TypedLink).store.write(text);
});

Given('the human typed {string} for the link, and paused', (world: TFlowWorld, text: string) => {
  const box = world.its(TypedLink);
  box.store.write(text);
  box.pause();
});

When('the typing pauses', (world: TFlowWorld) => {
  world.its(TypedLink).pause();
});

When('the server answers about {string}', async (world: TFlowWorld, link: string) => {
  await world.its(TypedLink).isAnswered(link);
});

Given('the server could not be reached about {string}', async (world: TFlowWorld, link: string) => {
  await world.its(TypedLink).isNotReached(link);
});

Then(
  'the server was asked about these links and no other:',
  (world: TFlowWorld, table: DataTable) => {
    expect(world.its(TypedLink).askedAbout).toEqual(table.raw().flat());
  },
);

Then(
  'the link is shown as {string} on {string}, with the branch {string}',
  (world: TFlowWorld, name: string, place: string, branch: string) => {
    const { store } = world.its(TypedLink);
    expect(store.found).toMatchObject({ name, place });
    expect(store.branch).toBe(branch);
  },
);

Then('it is said of the link {string}', (world: TFlowWorld, problem: string) => {
  expect(world.its(TypedLink).store.problem).toBe(problem);
});

Then('no link and no branch is shown, and nothing is said of the link', (world: TFlowWorld) => {
  const { store } = world.its(TypedLink);
  expect([store.found, store.branch, store.problem]).toEqual([null, null, null]);
});
