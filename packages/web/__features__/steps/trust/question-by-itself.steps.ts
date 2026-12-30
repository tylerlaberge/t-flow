import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { QuestionByItself } from './question-by-itself';

// The question of trust in an app that runs in no browser. "There" is that app.

const appOf = (world: TFlowWorld) => world.its(QuestionByItself);
const questionOf = (world: TFlowWorld) => appOf(world).stores.trust;

Given(
  'an app that asks whether the human trusts the repository, and can be answered',
  async (world: TFlowWorld) => {
    appOf(world).open();
    await expect.poll(() => questionOf(world).isAsked).toBe(true);
    expect(questionOf(world).canGive).toBe(true);
  },
);

When(
  'each of the keys {string}, {string}, {string}, {string} and {string} is pressed there',
  (world: TFlowWorld, ...keys: string[]) => {
    for (const key of keys) appOf(world).press(key);
  },
);

/** A key that it takes is one that the browser then does nothing with. */
Then('the app has taken none of them', (world: TFlowWorld) => {
  const { taken } = appOf(world);
  expect(taken.length).toBeGreaterThan(0);
  expect(taken).not.toContain(true);
});

Then('neither the Add work form nor the sheet of keys is open there', (world: TFlowWorld) => {
  const { addWork, shell } = appOf(world).stores;
  expect(addWork.isOpen).toBe(false);
  expect(shell.keysAreOpen).toBe(false);
});

Given('T-Flow will refuse the answer there, and say {string}', (world: TFlowWorld, why: string) => {
  appOf(world).willRefuse(why);
});

Given('the app there has lost its link to T-Flow', (world: TFlowWorld) => {
  const { services, stores } = appOf(world);
  services.events.drop();
  expect(stores.link.isLost).toBe(true);
});

Given('the human answers/answered there that they trust the repository', (world: TFlowWorld) =>
  questionOf(world).give(),
);

When('T-Flow says there that the repository is trusted', (world: TFlowWorld) => {
  appOf(world).saysThatItIsTrusted();
});

/** One request, which says no more than which repository it is about. */
Then('the app has sent just that to T-Flow', (world: TFlowWorld) => {
  expect(appOf(world).services.http.sent).toEqual([
    { path: '/api/project/trust', body: undefined },
  ]);
});

Then('the app has sent nothing to T-Flow', (world: TFlowWorld) => {
  expect(appOf(world).services.http.sent).toEqual([]);
});

Then('the app there still asks', (world: TFlowWorld) => {
  expect(questionOf(world).isAsked).toBe(true);
});

Then('the app there still asks, and says {string}', (world: TFlowWorld, why: string) => {
  expect(questionOf(world)).toMatchObject({ isAsked: true, refusal: why });
});

Then('the app there asks no more', (world: TFlowWorld) => {
  expect(questionOf(world).isAsked).toBe(false);
});

Then('the question can be answered there', (world: TFlowWorld) => {
  expect(questionOf(world).canGive).toBe(true);
});

Then('the question cannot be answered there', (world: TFlowWorld) => {
  expect(questionOf(world).canGive).toBe(false);
});
