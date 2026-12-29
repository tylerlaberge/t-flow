import { describe, expect, test } from 'vitest';
import { titleFromAgent } from '../../src/work/work-title.js';

describe('a title from an agent', () => {
  test('is kept without the space around it, and without what has no look of its own', () => {
    expect(titleFromAgent('  Refund a\u200b payment\ttwice ')).toBe('Refund a payment twice');
  });

  test('may be as long as a hundred characters, however each is written', () => {
    expect(titleFromAgent('💸'.repeat(100))).toBe('💸'.repeat(100));
    expect(() => titleFromAgent('💸'.repeat(101))).toThrow(
      'at most 100 characters, and this has 101',
    );
  });

  test.each(['', ' \t ', '\u200b', 'One\nTwo', 'One\u2028Two'])(
    'is refused when it is %j',
    (title) => {
      expect(() => titleFromAgent(title)).toThrow('A title');
    },
  );
});
