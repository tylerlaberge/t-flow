import { asWritten } from '@t-flow/testing/features/characters';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { wholePathOf } from '../../../src/repositories/typed-folder.js';

/** What the human typed into the app, whose home is /home/dana. */
class TypedFolder {
  typed = '';

  read(): string {
    return wholePathOf(this.typed, '/home/dana');
  }
}

/** A character that nobody can see is written by its number: `{U+0000}`. */
When('the human types the folder {string} into the app', (world: TFlowWorld, typed: string) => {
  world.its(TypedFolder).typed = asWritten(typed);
});

Then('T-Flow takes it for {string}', (world: TFlowWorld, whole: string) => {
  expect(world.its(TypedFolder).read()).toBe(whole);
});

Then('T-Flow does not take it, and says {string}', (world: TFlowWorld, why: string) => {
  expect(() => world.its(TypedFolder).read()).toThrow(
    expect.objectContaining({ code: 'invalid_input', message: why }),
  );
});
