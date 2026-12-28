import { describe, expect, test } from 'vitest';
import { FLOW_EXAMPLES } from '../../../src/stores/add-flow/flow-examples';

describe('the examples of the Add a flow form', () => {
  test('ask for no review by an agent: a developer who wants one says so, and brings it', () => {
    for (const { description } of FLOW_EXAMPLES) {
      expect(description).not.toMatch(/review(er)? agent|code-review/i);
    }
  });
});
