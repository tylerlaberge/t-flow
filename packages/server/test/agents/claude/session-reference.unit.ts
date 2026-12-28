import { describe, expect, test } from 'vitest';
import { SessionReference } from '../../../src/agents/claude/session-reference.js';

const SESSION = '5b3f2c1a-8d4e-4f6b-9a7c-2e1d0f9b8a6c';

describe('what T-Flow stores of a Claude agent', () => {
  test('reads back as it was written: the session, and the counts Claude Code may have kept', () => {
    const kept = [
      { inputTokens: 91_000, outputTokens: 370, costUsd: 0.0071 },
      { inputTokens: 153_000, outputTokens: 480, costUsd: 0.0078 },
    ];

    const read = SessionReference.read(new SessionReference(SESSION, kept).toString());

    expect(read).toEqual(new SessionReference(SESSION, kept));
  });

  test('is not read from the reference of another runtime: its agent begins anew', () => {
    expect(SessionReference.read('puppet:work-1')).toBeNull();
    expect(SessionReference.read('{"session":"not-a-uuid","kept":[]}')).toBeNull();
  });
});
