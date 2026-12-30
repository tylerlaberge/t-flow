import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SessionByItself } from './session-by-itself';

// A session that is open in no browser, so that its one tool call ends and its message still waits.

Given('a session in which the tool call {string} runs', (world: TFlowWorld, call: string) => {
  world.its(SessionByItself).runs(call);
});

Given(
  "the human's message {string} is queued in that session",
  (world: TFlowWorld, text: string) => {
    world.its(SessionByItself).queues(text);
  },
);

Given('the app has that session open', (world: TFlowWorld) => world.its(SessionByItself).open());

When('the app hears that the tool call has ended', (world: TFlowWorld) => {
  world.its(SessionByItself).callEnds();
});

/** The app says it beside each message that is queued. */
Then('the queued message says that it {string}', (world: TFlowWorld, when: string) => {
  const { session } = world.its(SessionByItself);
  expect(session.queued).toHaveLength(1);
  expect(session.queuedGoesIn).toBe(when);
});
