import { expect, test } from 'vitest';
import { ModelName } from '../../src/models/model-name.js';

test.each([
  ['an alias', 'opus'],
  ['an alias with a longer context', 'opus[1m]'],
  ['an id', 'claude-opus-5-6'],
  ['a cloud provider’s own', 'us.anthropic.claude-opus-5-6-v1:0'],
])('%s names a model: %s', (_kind, name) => {
  expect(ModelName.parse(name)).toBe(name);
});

test('the spaces around a name are dropped', () => {
  expect(ModelName.parse(' haiku ')).toBe('haiku');
});

test.each([
  ['nothing', ''],
  ['two words', 'the fast one'],
  ['something that begins like an option of a command', '--dangerously-skip-permissions'],
])('%s does not: "%s"', (_kind, name) => {
  expect(ModelName.safeParse(name).success).toBe(false);
});
