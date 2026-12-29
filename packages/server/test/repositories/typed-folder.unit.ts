import { describe, expect, test } from 'vitest';
import { wholePathOf } from '../../src/repositories/typed-folder.js';

const HOME = '/home/dana';

describe('a folder that was typed into the app', () => {
  test.each([
    ['/code/ledger', '/code/ledger'],
    ['~/code/ledger', '/home/dana/code/ledger'],
    ['~', '/home/dana'],
    ['/code/~/ledger', '/code/~/ledger'],
  ])('is the whole path that it stands for: %s', (typed, whole) => {
    expect(wholePathOf(typed, HOME)).toBe(whole);
  });

  test.each(['', 'code/ledger', './ledger', '~sam/ledger', '$HOME/ledger', '/code/led\0ger'])(
    'is refused where it could be any folder, or none: %j',
    (typed) => {
      expect(() => wholePathOf(typed, HOME)).toThrow(
        'Give the whole path of the folder, from / or from ~/.',
      );
    },
  );
});
