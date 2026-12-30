import type { WorkState } from '@t-flow/contract';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { type DrawnButton, DrawnQueue, RUNS } from './drawn-queue';

// The button that has the agent read a queued message now: pressed in a browser, and as it is drawn in none for
// each way that the work can stand.

When(
  'the human presses {string} beside the queued message {string}',
  async (world: TFlowWorld, name: string, text: string) => {
    if (name !== 'Send now' && name !== 'Stop and send now')
      throw new Error(`No button that sends a message now is called "${name}".`);
    await (await world.app()).work.session.sendNow(text, name).click();
  },
);

// Drawn in no browser

const STATES: readonly WorkState[] = [
  'working',
  'waiting',
  'paused',
  'queued',
  'interrupted',
  'failed',
];

for (const [runs, lines] of Object.entries(RUNS)) {
  Given(`work that is {word}, where ${runs}`, (world: TFlowWorld, word: string) => {
    const state = STATES.find((one) => one === word);
    if (state === undefined) throw new Error(`No message waits for work that is "${word}".`);
    world.its(DrawnQueue).isOf(state, lines);
  });
}

Given('the app shows a queued message of that work', (world: TFlowWorld) =>
  world.its(DrawnQueue).open(),
);

When('that app loses its link to T-Flow', (world: TFlowWorld) => {
  world.its(DrawnQueue).losesItsLink();
});

const namesOf = (buttons: DrawnButton[]) => buttons.map(({ name }) => name);

function buttonCalled(world: TFlowWorld, name: string): DrawnButton {
  const { buttons } = world.its(DrawnQueue);
  const button = buttons.find((one) => one.name === name);
  if (!button) throw new Error(`Beside the message is only: ${namesOf(buttons).join(', ')}.`);
  return button;
}

/** These, in this order, and no other. */
Then(
  'beside the message are the buttons {string} and {string}',
  (world: TFlowWorld, first: string, second: string) => {
    const { buttons } = world.its(DrawnQueue);
    expect(namesOf(buttons)).toEqual([first, second]);
    expect(buttons.map(({ canBePressed }) => canBePressed)).toEqual([true, true]);
  },
);

Then('the only button beside the message is {string}', (world: TFlowWorld, name: string) => {
  expect(namesOf(world.its(DrawnQueue).buttons)).toEqual([name]);
});

/** What the human reads when they point at it. */
Then(
  'the button {string} says of itself: {string}',
  (world: TFlowWorld, name: string, words: string) => {
    expect(buttonCalled(world, name).says).toBe(words);
  },
);

Then(
  'the button {string} beside the message cannot be pressed',
  (world: TFlowWorld, name: string) => {
    expect(buttonCalled(world, name).canBePressed).toBe(false);
  },
);
