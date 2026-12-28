import { describe, expect, test } from 'vitest';
import { FlowRequest } from '../../src/flows/flow-request.js';

const asked = new FlowRequest({ description: 'A task I describe. I confirm the result.' }, []).text(
  null,
);

describe('what Claude is told of flows', () => {
  test('names no agent and no skill of T-Flow’s: there is none for a step to use', () => {
    expect(asked).not.toContain('t-flow:');
  });

  test('shows no flow with a review by an agent, which not every developer wants', () => {
    expect(asked).not.toMatch(/review(er)? agent|code-review/i);
  });

  test('says to name an agent or a skill only when the description does', () => {
    expect(asked).toContain('Name no tool, agent or skill unless the description does');
  });
});
