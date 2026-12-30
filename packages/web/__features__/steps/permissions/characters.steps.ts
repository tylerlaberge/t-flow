import { asWritten } from '@t-flow/testing/features/characters';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DocString, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { type VisiblePart, visibleParts } from '../../../src/stores/session/visible-text';

// A text that a person decides by, as the app draws it. A character that nobody would see in a scenario
// is written there by its number: {U+202E}.

/** The text, and what is drawn of it: its own words, and numbers in the place of characters. */
class DrawnText {
  text = '';
  parts: VisiblePart[] = [];

  draw(written: string): void {
    this.text = asWritten(written);
    this.parts = visibleParts(this.text);
  }
}

When('a permission has the text {string}', (world: TFlowWorld, text: string) => {
  world.its(DrawnText).draw(text);
});

When('a permission has this text:', (world: TFlowWorld, text: DocString) => {
  world.its(DrawnText).draw(`${text}`);
});

/** `rm [U+202E]x`: what stands in brackets is drawn as a number, set apart from the words around it. */
Then(
  'the human reads {string}, where brackets mark the number of a character',
  (world: TFlowWorld, drawn: string) => {
    const { parts } = world.its(DrawnText);
    const read = parts.map(({ text, isEscape }) => (isEscape ? `[${text}]` : text)).join('');
    expect(read).toBe(asWritten(drawn));
  },
);

Then('the human reads it as it is written', (world: TFlowWorld) => {
  const { text, parts } = world.its(DrawnText);
  expect(parts).toEqual([{ text, isEscape: false }]);
});

Then('there is nothing to read', (world: TFlowWorld) => {
  expect(world.its(DrawnText).parts).toEqual([]);
});
