import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { KeyCookie } from '../../../src/access/key-cookie.js';
import { ServerKey } from '../../../src/access/server-key.js';

// A key by itself, as text, and the cookies that a browser shows.

class Written {
  readonly key = ServerKey.random();
  read: ServerKey | null = null;
  shown: string[] | null = null;

  /** The key as it was read from what was written down of it. */
  get again(): ServerKey {
    if (this.read === null) throw new Error('No key was read.');
    return this.read;
  }
}

const NOT_THE_KEY: Record<string, (key: ServerKey) => string> = {
  'nothing at all': () => '',
  'itself without its first letter': ({ text }) => text.slice(1),
  'itself with a space after it': ({ text }) => `${text} `,
  'itself in capital letters': ({ text }) => text.toUpperCase(),
  'its key for turns': ({ forTurns }) => forTurns.text,
};

const NO_WHOLE_KEY: Record<string, (text: string) => string> = {
  'an empty text': () => '',
  'its first 20 letters': (text) => text.slice(0, 20),
  'itself written twice': (text) => `${text}${text}`,
  '42 times the letter x': () => 'x'.repeat(42),
  'itself with a line after it': (text) => `${text}\n`,
};

Given('a key', (world: TFlowWorld) => {
  expect(world.its(Written).key.text).not.toBe('');
});

When('it is written down and read again', (world: TFlowWorld) => {
  const written = world.its(Written);
  written.read = ServerKey.read(written.key.text);
});

Then('the one that was read matches it', (world: TFlowWorld) => {
  const { key, again } = world.its(Written);
  expect(key.matches(again.text)).toBe(true);
});

for (const [what, shown] of Object.entries(NOT_THE_KEY)) {
  Then(`it does not match ${what}`, (world: TFlowWorld) => {
    const { key } = world.its(Written);
    expect(key.matches(shown(key))).toBe(false);
  });
}

for (const [what, written] of Object.entries(NO_WHOLE_KEY)) {
  Then(`no key is read from ${what}`, (world: TFlowWorld) => {
    expect(ServerKey.read(written(world.its(Written).key.text))).toBeNull();
  });
}

Then('the key for turns of the one that was read is that of the first', (world: TFlowWorld) => {
  const { key, again } = world.its(Written);
  expect(again.forTurns.text).toBe(key.forTurns.text);
});

Then('its key for turns is not that of another key', (world: TFlowWorld) => {
  const { key } = world.its(Written);
  expect(ServerKey.random().forTurns.text).not.toBe(key.forTurns.text);
});

// The cookies of a browser

When(
  'a browser shows T-Flow on port {int} the cookies {string}',
  (world: TFlowWorld, port: number, header: string) => {
    world.its(Written).shown = new KeyCookie(port).shownIn(header);
  },
);

When('a browser shows T-Flow on port {int} no cookies', (world: TFlowWorld, port: number) => {
  world.its(Written).shown = new KeyCookie(port).shownIn(undefined);
});

/** No words are no key, which is not the same as an empty one. */
Then('these are taken for keys, in this order: {string}', (world: TFlowWorld, keys: string) => {
  expect(world.its(Written).shown).toEqual(keys === '' ? [] : keys.split(', '));
});
