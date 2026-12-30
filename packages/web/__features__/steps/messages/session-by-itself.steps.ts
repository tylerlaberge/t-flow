import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { SessionByItself } from './session-by-itself';

// A session that is open in no browser, so that the tool call of its agent ends and its message still waits.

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

When(
  'the app hears that a subagent in the background started the tool call {string}',
  (world: TFlowWorld, call: string) => {
    world.its(SessionByItself).subagentCalls(call);
  },
);

When('the app hears that the call of the subagent has ended', (world: TFlowWorld) => {
  world.its(SessionByItself).subagentsCallEnds();
});

Given('the agent has read that message, which the app does not know yet', (world: TFlowWorld) => {
  world.its(SessionByItself).isRead = true;
});

When('the human sends that message now', (world: TFlowWorld) =>
  world.its(SessionByItself).sendsNow(),
);

Then('T-Flow has refused that once', (world: TFlowWorld) => {
  expect(world.its(SessionByItself).refusals).toBe(1);
});

Then('no message is queued in that session once the app knows', (world: TFlowWorld) => {
  world.its(SessionByItself).hearsThatItIsRead();
  expect(world.its(SessionByItself).session.queued).toEqual([]);
});

/** The app says it beside each message that is queued. */
Then('the queued message says that it {string}', (world: TFlowWorld, when: string) => {
  const { session } = world.its(SessionByItself);
  expect(session.queued).toHaveLength(1);
  expect(session.queuedGoesIn).toBe(when);
});
