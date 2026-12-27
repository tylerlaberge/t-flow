import { expect, test } from 'vitest';
import { FailureWords } from '../../../src/agents/claude/failure-words.js';

test('a model this account cannot use: says each place it may have been named', () => {
  const said = new FailureWords().ofApi('model_not_found', '');

  expect(said).toContain('picked for this work');
  expect(said).toContain('.t-flow/flows.yaml');
  expect(said).toContain('.t-flow/settings.yaml');
});
