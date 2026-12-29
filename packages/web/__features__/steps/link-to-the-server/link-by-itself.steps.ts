import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { LinkByItself } from './link-by-itself';

// The link of the app to T-Flow, with no page. "It" is the app: what it says is the word that its status bar
// has, and whether it shows the banner "Link lost" or the page about the key.

Given('a browser that has no key', (world: TFlowWorld) => {
  world.its(LinkByItself).hasNoKey();
});

Given('no T-Flow is running', (world: TFlowWorld) => {
  world.its(LinkByItself).hasNobodyThere();
});

Given('the app is open there', (world: TFlowWorld) => {
  world.its(LinkByItself).open();
});

When('the app opens there', (world: TFlowWorld) => {
  world.its(LinkByItself).open();
});

Given('the app is open, and linked', (world: TFlowWorld) => {
  const app = world.its(LinkByItself);
  app.open();
  expect(app.link.word).toBe('LINKED');
});

Given('the browser was given the key', (world: TFlowWorld) => {
  world.its(LinkByItself).isLetIn();
});

Given('T-Flow has answered that it takes a key', (world: TFlowWorld) =>
  world.its(LinkByItself).outside.answers(),
);

When('the app has found nobody to ask', (world: TFlowWorld) =>
  world.its(LinkByItself).outside.answers(),
);

/** The wait before its next try is over. */
When('the app tries again', (world: TFlowWorld) => {
  world.its(LinkByItself).outside.timePasses();
});

When('the connection to T-Flow breaks', (world: TFlowWorld) => {
  world.its(LinkByItself).outside.breaks();
});

When('T-Flow refuses a request of the app, since it shows no key', (world: TFlowWorld) => {
  world.its(LinkByItself).isRefused();
});

// What it says

Then('it says that it is linking up', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link.word).toBe('LINKING');
});

Then('it says that it is linked', (world: TFlowWorld) => {
  const { link } = world.its(LinkByItself);
  expect(link.word).toBe('LINKED');
  expect(link.canAct).toBe(true);
});

Then('it says neither that the link is lost nor that it has no key', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link).toMatchObject({ isLost: false, hasNoKey: false });
});

Then('it says that the link is lost', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link).toMatchObject({ isLost: true, word: 'LINK LOST' });
});

Then('it does not say that the link is lost', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link.isLost).toBe(false);
});

Then('it says that it has no key', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link).toMatchObject({ hasNoKey: true, word: 'NO KEY' });
});

Then('it does not say that it has no key', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link.hasNoKey).toBe(false);
});

Then('after the answer it still says so', async (world: TFlowWorld) => {
  const app = world.its(LinkByItself);
  await app.outside.answers();
  expect(app.link.hasNoKey).toBe(true);
});

Then('nothing can be done there', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).link.canAct).toBe(false);
});

// Whether it tries again

Then('it has tried {int} times in all, and will try again', (world: TFlowWorld, times: number) => {
  const { outside } = world.its(LinkByItself);
  expect(outside.tries).toBe(times);
  expect(outside.isWaitedFor).toBe(true);
});

Then('it will try again', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).outside.isWaitedFor).toBe(true);
});

Then('it will not try again', (world: TFlowWorld) => {
  expect(world.its(LinkByItself).outside.isWaitedFor).toBe(false);
});
