import { describe, expect, test } from 'vitest';
import { KeyCookie } from '../../src/access/key-cookie.js';
import { ServerKey } from '../../src/access/server-key.js';

describe('a key', () => {
  test('matches itself as it was written down, and nothing that is nearly it', () => {
    const key = ServerKey.random();

    expect(key.matches(ServerKey.read(key.text)?.text ?? '')).toBe(true);
    for (const shown of ['', key.text.slice(1), `${key.text} `, key.text.toUpperCase()]) {
      expect(key.matches(shown)).toBe(false);
    }
  });

  test('is not read from a file that was cut short, or that holds something else', () => {
    const { text } = ServerKey.random();

    for (const written of ['', text.slice(0, 20), `${text}${text}`, 'x'.repeat(42), `${text}\n`]) {
      expect(ServerKey.read(written)).toBeNull();
    }
  });

  test('has another for turns, which is the same each time and opens nothing of its own', () => {
    const key = ServerKey.random();

    expect(key.forTurns.text).toBe(ServerKey.read(key.text)?.forTurns.text);
    expect(key.matches(key.forTurns.text)).toBe(false);
    expect(key.forTurns.text).not.toBe(ServerKey.random().forTurns.text);
  });
});

describe('the cookies of a browser', () => {
  const cookie = new KeyCookie(4317);

  test('show the key of this port alone, among those of others', () => {
    const header =
      'theme=dark; t-flow-key-43170=longer; t-flow-key-4317=mine; t-flow-key-431=short';

    expect(cookie.shownIn(header)).toEqual(['mine']);
  });

  test('show each of several under the name: one that another server set does not hide the key', () => {
    expect(cookie.shownIn('t-flow-key-4317=theirs; t-flow-key-4317=mine')).toEqual([
      'theirs',
      'mine',
    ]);
  });

  test('show nothing when there are none', () => {
    expect(cookie.shownIn(undefined)).toEqual([]);
    expect(cookie.shownIn('')).toEqual([]);
  });
});
